import React, { useEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'

import { procurementApi } from '../api/client'
import { procurementKeys } from '../api/queryKeys'
import {
  SourcingSettings,
  canLaunch,
  defaultSourcingValue,
  effectiveQueryCount,
  plural,
  sourcesPerSubstance,
  sourcingValueFromPlan,
  useSourcingSettings,
} from './SourcingSettings'
import { effectiveSourcing, profileSettings } from '../lib/sourcingProfiles'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertTriangle, Search } from './icons'

/** Launch one run over many substances.
 *
 * The reach control is a ladder rather than a row of independent checkboxes
 * because the steps depend on each other: there is nobody to write to before
 * contacts are collected, and no request to send before an RFQ is approved.
 * Independent switches would let an operator ask for a state the system cannot
 * reach and would have to silently ignore — and a setting that is silently
 * ignored is worse than one that is missing.
 */

const REACH_STEPS = [
  {
    id: 'SOURCING',
    label: 'Только найти поставщиков',
    detail: 'Открытый поиск и предварительная оценка по каждому веществу. Ничего наружу не уходит.',
  },
  {
    id: 'CONTACTS',
    label: '+ собрать контакты',
    detail: 'Дочитать сайты найденных компаний и карточки в каталогах, чтобы было куда писать.',
  },
  {
    id: 'OUTREACH',
    label: '+ разослать запросы и начать переговоры',
    detail: 'Запросы цен уходят сами. Если ниже отмечено согласование — сначала один экран: кому пишем и что спрашиваем.',
  },
  {
    id: 'NEGOTIATION',
    label: '+ вести переговоры до сравнимых предложений',
    detail: 'Агент ведёт переписку сам. Закупочных решений он не принимает: где нужно суждение, спросит вас в разделе «Нужно ваше решение».',
  },
]

const CHANNELS = [
  ['EMAIL', 'Email'],
  ['WHATSAPP', 'WhatsApp'],
  ['ECHEMI', 'Echemi'],
  ['WEB_FORM', 'Формы на сайтах'],
]

const mutationMessage = error => error?.response?.data?.message || error?.message

// The last launch's choices become the next launch's defaults, so a
// purchaser who settled on "no approvals, e-mail and Echemi" sets it once.
// v2: approvals became opt-in. A plan remembered under the old key carried
// them switched on only because that was the default then.
const LAST_PLAN_KEY = 'procurement.lastCampaignPlan.v2'

function readLastPlan() {
  try { return JSON.parse(window.localStorage.getItem(LAST_PLAN_KEY) || 'null') || {} } catch { return {} }
}

function rememberPlan(plan) {
  try { window.localStorage.setItem(LAST_PLAN_KEY, JSON.stringify(plan)) } catch { /* defaults stay as shipped */ }
}

const REACH_SHORT = {
  SOURCING: 'только поиск',
  CONTACTS: 'поиск и контакты',
  OUTREACH: 'до рассылки запросов',
  NEGOTIATION: 'до сравнимых предложений',
}

// A launch that timed out on the way back may still have created the campaign.
// Looked for by the file it came from, and only among campaigns started since
// the press, so an older run from the same file is never mistaken for it.
const LAUNCH_CLOCK_SKEW_MS = 60_000

async function findLaunched(importId, startedAt) {
  if (!importId) return null
  try {
    const { items = [] } = await procurementApi.campaigns()
    return items.find(item => item.importId === importId
      && Date.parse(item.createdAt) >= startedAt - LAUNCH_CLOCK_SKEW_MS) || null
  } catch {
    return null
  }
}

export function CampaignLaunchPanel({
  cardIds = [],
  importId,
  substanceName,
  cas,
  canEdit,
  onLaunched,
  onCancel,
  // An existing campaign: the panel edits its plan instead of launching one.
  campaign,
  onSaved,
  // One summary line and the launch button; the full form opens on request.
  compact = false,
}) {
  const editing = Boolean(campaign)
  const [last] = useState(() => (editing ? {} : readLastPlan()))
  const plan = campaign?.plan || last
  const [expanded, setExpanded] = useState(!compact)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const sharedSettings = useSourcingSettings()
  // Set before the request leaves, not after React re-renders: a second press
  // in the same frame still sees `isPending` false and would launch again.
  const inFlight = useRef(false)
  const [sourcing, setSourcing] = useState(() => defaultSourcingValue({ campaign: true }))
  const settings = profileSettings(sharedSettings, sourcing.profileId)
  const [reach, setReach] = useState(plan?.reach || 'OUTREACH')
  const [channels, setChannels] = useState(plan?.channels || ['EMAIL', 'WHATSAPP', 'ECHEMI', 'WEB_FORM'])
  const [approveRfq, setApproveRfq] = useState(plan?.approveRfq ?? false)
  const [draftFirst, setDraftFirst] = useState(plan?.draftFirst ?? false)
  const [confirmCandidates, setConfirmCandidates] = useState(plan?.confirmCandidates ?? false)
  // The stored plan's search settings can only be read once the query and
  // engine lists have loaded; seeded then, once.
  const seeded = useRef(false)
  useEffect(() => {
    if (!editing || seeded.current || settings.isLoading) return
    seeded.current = true
    setSourcing(sourcingValueFromPlan(plan, settings))
  }, [editing, plan, settings])

  // The plan as the API takes it, for a launch and for a change alike.
  const planPayload = () => {
    const current = effectiveSourcing(sourcing, settings)
    return {
    reach,
    channels,
    approveRfq,
    draftFirst,
    confirmCandidates,
    // Depth is chosen as results-per-query; the API takes the analysis
    // budget, which is that spread back over the queries it will issue.
    maxResults: sourcesPerSubstance(
      current.depth,
      effectiveQueryCount(settings.templates, current.queryIds, current.synonymLimit),
      settings.maxAnalysedSources,
    ),
    siteProbe: current.siteProbe,
    synonymLimit: current.synonymLimit,
    ratingMode: current.ratingMode,
    ...(settings.profileId ? { queryProfileId: settings.profileId } : {}),
    ...current.queryIds.length ? { queryTemplateIds: current.queryIds } : {},
    ...current.engineIds.length ? { engineIds: current.engineIds } : {},
    }
  }

  const start = useMutation({
    mutationFn: () => {
      const startedAt = Date.now()
      if (editing) return procurementApi.changeCampaignSettings(campaign.campaignId, planPayload())
      return procurementApi.startCampaign({
        cardIds,
        ...(importId ? { importId } : {}),
        ...planPayload(),
      }).catch(async error => {
        // A refusal is a refusal; only a lost answer may hide a launch.
        const status = error?.response?.status
        if (status && status < 500) throw error
        const launched = await findLaunched(importId, startedAt)
        if (launched) return launched
        throw error
      })
    },
    onSuccess: result => {
      queryClient.invalidateQueries({ queryKey: procurementKeys.campaigns() })
      if (editing) {
        onSaved?.(result)
        return
      }
      rememberPlan({ reach, channels, approveRfq, draftFirst, confirmCandidates })
      onLaunched?.(result)
      navigate(`/procurement/campaigns/${result.campaignId}`)
    },
    onSettled: (_result, error) => {
      // Released only on failure when launching: after a success the page is
      // leaving, and a button that comes back to life for that moment invites
      // a second press. Settings stay on the page, so they are released.
      if (error || editing) inFlight.current = false
    },
  })

  const launch = () => {
    if (inFlight.current) return
    inFlight.current = true
    start.mutate()
  }
  const busy = start.isPending || (!editing && start.isSuccess)

  const sendsAnything = reach !== 'SOURCING' && reach !== 'CONTACTS'
  const ready = (editing || cardIds.length > 0) && canLaunch(settings, sourcing) && (!sendsAnything || channels.length > 0)

  const members = campaign?.members || []
  const notSearched = members.filter(member => member.stage === 'QUEUED').length
  const waiting = members.filter(member => member.stage === 'AWAITING_REVIEW').length

  return <Card className="pr-sourcing-launch"><CardHeader><div>
    {editing
      ? <>
        <CardTitle>Настройки закупки</CardTitle>
        <p>Изменения действуют на то, что ещё впереди; сделанное не переделывается. Поиск — для {notSearched} {plural(notSearched, 'вещества', 'веществ', 'веществ')}, которые ещё не искали. Снятая проверка сразу применится и к {waiting} {plural(waiting, 'веществу', 'веществам', 'веществам')}, ждущим согласования. Более далёкая ступень «Довести до» продолжит остановленные вещества с их готовым поиском.</p>
      </>
      : <>
        <CardTitle>Запуск по {cardIds.length} {plural(cardIds.length, 'веществу', 'веществам', 'веществам')}</CardTitle>
        <p>Те же настройки, что и у поиска по одной карточке — результат можно сравнивать с исследованными вручную.</p>
      </>}
  </div></CardHeader><CardContent>
    {start.error && <Alert><AlertTriangle /><AlertTitle>Запуск не выполнен</AlertTitle><AlertDescription>{mutationMessage(start.error)}</AlertDescription></Alert>}

    {!expanded && <div className="pr-launch-summary">
      <p>
        <strong>{REACH_SHORT[reach]}</strong>
        {sendsAnything && <> · {channels.map(id => CHANNELS.find(([value]) => value === id)?.[1] || id).join(', ') || 'нет каналов'}</>}
        {sendsAnything && <> · {[confirmCandidates && 'проверка поставщиков', approveRfq && 'согласование текста запроса', draftFirst && 'каждое письмо'].filter(Boolean).join(', ') || 'без согласований, агент сам дойдёт до предложений'}</>}
      </p>
      <Button variant="ghost" size="sm" onPress={() => setExpanded(true)}>Изменить параметры</Button>
    </div>}

    {expanded && <>
    <fieldset className="pr-reach-ladder">
      <legend>Довести до</legend>
      {REACH_STEPS.map(step => <label key={step.id} className={reach === step.id ? 'is-selected' : undefined}>
        <input
          type="radio"
          name="campaign-reach"
          checked={reach === step.id}
          disabled={start.isPending}
          onChange={() => setReach(step.id)}
        />
        <span><strong>{step.label}</strong>{step.detail}</span>
      </label>)}
    </fieldset>

    {sendsAnything && <>
      <fieldset className="pr-campaign-channels">
        <legend>Куда отправлять запросы</legend>
        {CHANNELS.map(([id, label]) => <label key={id}>
          <input
            type="checkbox"
            checked={channels.includes(id)}
            disabled={start.isPending}
            onChange={event => setChannels(current => event.target.checked
              ? [...new Set([...current, id])]
              : current.filter(value => value !== id))}
          />
          <span>{label}</span>
        </label>)}
        {!channels.length && <p className="pr-note">Выберите хотя бы один канал — иначе запросу некуда уйти.</p>}
      </fieldset>

      <fieldset className="pr-campaign-approval">
        <legend>Согласования (по умолчанию выключены)</legend>
        <label>
          <input type="checkbox" checked={confirmCandidates} disabled={start.isPending} onChange={event => setConfirmCandidates(event.target.checked)} />
          <span><strong>Проверять найденных поставщиков перед рассылкой</strong>Вы подтверждаете каждую найденную компанию как производителя или дистрибьютора. Если снять — агент сам примет роль, к которой пришли доказательства; компании с неясной ролью он не трогает и не пишет им.</span>
        </label>
        <label>
          <input type="checkbox" checked={approveRfq} disabled={start.isPending} onChange={event => setApproveRfq(event.target.checked)} />
          <span><strong>Согласовать текст запроса перед первой отправкой</strong>Один экран на всю закупку: кому пишем и что спрашиваем. Это согласование покрывает всю рассылку, включая заявки на площадках.</span>
        </label>
        <label>
          <input type="checkbox" checked={draftFirst} disabled={start.isPending} onChange={event => setDraftFirst(event.target.checked)} />
          <span><strong>Показывать каждое письмо до отправки</strong>Сверх согласования текста запроса. В большой закупке это возвращает работу по письму за письмом — включайте, когда переписка идёт с новой площадкой.</span>
        </label>
      </fieldset>
      {!confirmCandidates && !approveRfq && !draftFirst && <p className="pr-note">Без согласований: агент сам найдёт поставщиков, отправит запросы цен и соберёт коммерческие предложения. Компании, роль которых по найденным данным неясна, он не трогает — они останутся вам на решение. Отметьте пункты выше, если хотите проверить, кому и что уйдёт.</p>}
    </>}

    <SourcingSettings
      settings={settings}
      value={sourcing}
      onChange={setSourcing}
      disabled={start.isPending}
      canEdit={canEdit}
      cas={cas}
      substanceName={substanceName}
      substanceCount={editing ? Math.max(1, notSearched) : cardIds.length}
    />
    </>}

    <div className="pr-sourcing-launch__controls">
      <Button isDisabled={!ready || busy} onPress={launch}>
        <Search className={busy ? 'pr-spin' : undefined} />
        {editing
          ? (start.isPending ? 'Сохраняем…' : 'Сохранить настройки')
          : start.isSuccess ? 'Запущено, открываем закупку…' : start.isPending ? 'Запускаем…' : `Запустить по ${cardIds.length}`}
      </Button>
      {onCancel && <Button variant="outline" isDisabled={busy} onPress={onCancel}>Отмена</Button>}
    </div>
    <p className="pr-note">Ошибка по одному веществу не останавливает остальные: она записывается в строку этого вещества, а закупка идёт дальше.</p>
  </CardContent></Card>
}
