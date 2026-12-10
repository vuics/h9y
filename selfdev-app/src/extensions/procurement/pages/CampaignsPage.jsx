import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'

import { procurementApi } from '../api/client'
import { procurementKeys } from '../api/queryKeys'
import { LoadingState, ErrorState, EmptyState } from '../components/AsyncState'
import { PurchaseStart } from '../components/PurchaseStart'
import { useProcurementPermissions } from '../hooks/useProcurementPermissions'
import { purchaseSentence, purchaseSize } from '../lib/purchases'
import { Button } from '@/components/ui/button'
import { ChevronRight } from '../components/icons'
import { CampaignPhaseBar } from '../components/CampaignPhaseBar'

const REACH = {
  SOURCING: 'только поиск поставщиков',
  CONTACTS: 'поиск поставщиков и их адресов',
  OUTREACH: 'до запроса цен',
  NEGOTIATION: 'до сравнимых предложений',
}

/** One purchase as a line: what it is, how far it got, what it is doing. */
function PurchaseRow({ row }) {
  const navigate = useNavigate()
  const sentence = purchaseSentence(row)
  const size = purchaseSize(row)
  const total = row.progress?.total || 0
  const phases = row.progress?.phases
  const cas = row.substance?.casNumber
  return <Link to={`/procurement/campaigns/${row.campaignId}`} className="pr-purchase" data-status={row.status}>
    <div className="pr-purchase__name">
      <strong>{row.title}</strong>
      <span>{[cas && `CAS ${cas}`, size, REACH[row.reach], row.createdAt && new Date(row.createdAt).toLocaleDateString('ru-RU')].filter(Boolean).join(' · ')}</span>
    </div>
    {/* Where its substances stand, in words; each part opens those positions. */}
    {total > 0 && phases
      ? <div className="pr-campaign-row-progress">
        <CampaignPhaseBar counts={phases} onOpen={key => navigate(`/procurement/campaigns/${row.campaignId}?filter=phase:${key}`)} />
      </div>
      : <div />}
    <div className={`pr-purchase__state pr-purchase__state--${sentence.tone}`}><i aria-hidden="true" />{sentence.text}</div>
    <ChevronRight size={16} className="pr-purchase__open" />
  </Link>
}

export default function CampaignsPage() {
  const { canWriteCards } = useProcurementPermissions()
  const [showStopped, setShowStopped] = useState(false)
  const query = useQuery({
    queryKey: procurementKeys.campaigns(),
    queryFn: ({ signal }) => procurementApi.campaigns(signal),
    // One poll covers every running campaign in the list; the detail page
    // polls only the one that is open.
    refetchInterval: data => (data?.items || []).some(item => item.status === 'RUNNING') ? 5000 : false,
  })

  const all = query.data?.items || []
  // A stopped campaign is history, not work: with the duplicates of one list
  // stopped, the list is back to the campaigns someone is acting on.
  const stoppedCount = all.filter(item => item.status === 'CANCELLED').length
  const items = showStopped ? all : all.filter(item => item.status !== 'CANCELLED')

  return <div className="pr-stack pr-stack--lg">
    <PurchaseStart canWrite={canWriteCards} startOpen={query.isSuccess && !all.length} />
    <section className="pr-stack">
      <h2>Ваши закупки</h2>
      {query.isLoading
        ? <LoadingState />
        : query.isError && !query.data
          ? <ErrorState error={query.error} onRetry={query.refetch} />
          : items.length
            ? <div className="pr-purchase-list">{items.map(row => <PurchaseRow key={row.campaignId} row={row} />)}</div>
            : <EmptyState title="Закупок ещё не было" description="Введите вещество или список выше — поиск, контакты и рассылка пойдут сами, а решения соберутся во вкладке «Нужно ваше решение»." />}
      {stoppedCount > 0 && <div className="pr-inline-actions">
        <Button variant="ghost" size="sm" onPress={() => setShowStopped(value => !value)}>
          {showStopped ? 'Скрыть остановленные' : `Показать остановленные (${stoppedCount})`}
        </Button>
      </div>}
    </section>
  </div>
}
