import React, { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { procurementApi } from '../api/client'
import { procurementKeys } from '../api/queryKeys'
import { DetailLayout } from '../components/DetailLayout'
import { LoadingState, ErrorState, EmptyState } from '../components/AsyncState'
import { ProposalExclusions } from '../components/ProposalExclusions'
import { StatusBadge } from '../components/StatusBadge'
import { SupplierLink } from '../components/SupplierLink'
import { RouterLinkButton } from '../../../components/RouterLinkButton'
import { useProcurementPermissions } from '../hooks/useProcurementPermissions'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { AlertTriangle, ExternalLink, MessageSquare } from '../components/icons'
import { formatPrice } from '../lib/price'
import { leadTimeWords, offerBasisWords, quantityWords } from '../lib/offers'

const fields = [
  ['price', 'Цена', formatPrice],
  ['quantity', 'Количество', value => quantityWords(value.quantity)], ['moq', 'Минимальный заказ', value => quantityWords(value.moq)],
  ['incoterm', 'Условия доставки', value => offerBasisWords(value)],
  ['leadTime', 'Срок поставки', value => leadTimeWords(value.leadTime)], ['paymentTerms', 'Условия оплаты', value => value.paymentTerms],
  ['grade', 'Квалификация', value => value.grade], ['purity', 'Чистота', value => value.purity],
  ['sampleAvailable', 'Образец', value => value.sampleAvailable],
]

export default function ProposalDetailPage() {
  const { proposalId } = useParams()
  const { canReadCommunications, canWriteSupplierResponses } = useProcurementPermissions()
  const [clarification, setClarification] = useState(null)
  const query = useQuery({ queryKey: procurementKeys.proposal(proposalId), queryFn: ({ signal }) => procurementApi.proposal(proposalId, signal) })
  const clarify = useMutation({
    mutationFn: language => procurementApi.prepareSupplierClarification(proposalId, language),
    onSuccess: setClarification,
  })
  if (query.isLoading) return <LoadingState />
  if (query.isError) return <ErrorState error={query.error} onRetry={query.refetch} />
  if (!query.data) return <EmptyState title="Предложение не найдено" />
  const proposal = query.data
  const clarificationError = clarify.error?.response?.data?.message || clarify.error?.message
  const actions = proposal.negotiationId && canWriteSupplierResponses ? <RouterLinkButton to={`/procurement/negotiations/${proposal.negotiationId}/responses/new`}><MessageSquare />Добавить ответ</RouterLinkButton> : null
  return <DetailLayout backTo="/procurement/proposals" backLabel="Все предложения" eyebrow={proposal.revision > 1 ? `Предложение, ${proposal.revision}-я редакция` : 'Предложение'} title={proposal.supplierName} status={<StatusBadge status={proposal.completeness} />} meta={<><SupplierLink supplierId={proposal.supplierId} name={proposal.supplierName} /> · <Link to={`/procurement/requests/${proposal.cardId}`}>{proposal.cardTitle || `Карточка #${proposal.cardId}`}</Link> · Вещество: <StatusBadge status={proposal.productIdentityStatus === 'UNVERIFIED' ? 'UNVERIFIED_IDENTITY' : proposal.productIdentityStatus} compact /></>} actions={actions} warnings={<>{proposal.excluded && <Alert><AlertTriangle /><AlertTitle>Предложение исключено</AlertTitle><AlertDescription>{proposal.excluded.reason}. Сравнение и закупка его не учитывают.</AlertDescription></Alert>}{proposal.warnings?.length > 0 && <Alert><AlertTriangle /><AlertTitle>Предложение нельзя считать полностью готовым</AlertTitle><AlertDescription><ul>{proposal.warnings.map(warning => <li key={warning}>{warning}</li>)}</ul></AlertDescription></Alert>}{clarify.isError && <Alert><AlertTriangle /><AlertTitle>Уточнение не подготовлено</AlertTitle><AlertDescription>{clarificationError}</AlertDescription></Alert>}</>}>
    <Card><CardHeader><CardTitle>Коммерческие условия</CardTitle><CardAction><Link to={`/procurement/proposals/compare?cardId=${proposal.cardId}`}>Сравнить со всеми предложениями</Link></CardAction></CardHeader><CardContent><div className="pr-field-grid">{fields.map(([key, label, format]) => { const value = format(proposal); const state = proposal.fieldStates?.[key] || (value ? 'PRESENT' : 'UNKNOWN'); const quote = proposal.evidence?.[key]?.[0]?.quote; return <div className={`pr-field pr-field--${state.toLowerCase()}`} key={key}><div><span>{label}</span>{state !== 'PRESENT' && <StatusBadge status={state} compact />}</div><strong>{value || 'Не указано'}</strong>{proposal.originalValues?.[key] && <small>Исходное значение: {proposal.originalValues[key]}</small>}{/* The sentence the value was read from. A field with a number and no quote behind it is a claim; with the quote it is evidence. */}{quote && <blockquote className="pr-evidence">«{quote}»</blockquote>}</div> })}</div></CardContent></Card>
    <ProposalExclusions proposal={proposal} canEdit={canWriteSupplierResponses} />
    <Card><CardHeader><CardTitle>Документы</CardTitle></CardHeader><CardContent><div className="pr-documents"><div><strong>Паспорт качества</strong><StatusBadge status={proposal.coa} /></div><div><strong>Техническое описание</strong><StatusBadge status={proposal.tds} /></div><div><strong>Паспорт безопасности</strong><StatusBadge status={proposal.sds} /></div></div><p className="pr-note">«Заявлен во вложении» — поставщик написал, что приложил документ. «Получен» — файл действительно пришёл и прочитан.</p>{proposal.attachments?.length > 0 && <div className="pr-attachment-list">{proposal.attachments.map(item => <a key={item.id} href={procurementApi.supplierAttachmentUrl(item.id)} target="_blank" rel="noreferrer"><div><strong>{item.filename}</strong><span>{(item.size / 1024).toFixed(1)} КБ · {item.contentType}</span></div><StatusBadge status={item.status} compact /><ExternalLink size={14} /></a>)}</div>}</CardContent></Card>
    {canReadCommunications && <Card><CardHeader><CardTitle>Уточнение поставщику</CardTitle><CardAction><div className="pr-inline-actions"><Button variant="outline" size="sm" isDisabled={clarify.isPending} onPress={() => clarify.mutate('ru')}>Черновик на русском</Button><Button variant="outline" size="sm" isDisabled={clarify.isPending} onPress={() => clarify.mutate('en')}>Черновик на английском</Button></div></CardAction></CardHeader><CardContent>{clarification ? <><p className="pr-note">Черновик собран по тому, чего не хватает в ответе. Он не сохранён и не отправлен.</p><Textarea value={clarification.draft} readOnly rows={12} /><div className="pr-inline-actions"><Button size="sm" onPress={() => navigator.clipboard.writeText(clarification.draft)}>Копировать</Button><StatusBadge status={clarification.language.toUpperCase()} compact /></div></> : <p className="pr-note">Подготовьте письмо с вопросами о том, чего не хватает в ответе. Отправить его можно из переписки с поставщиком.</p>}</CardContent></Card>}
    <Card><CardHeader><CardTitle>Источники</CardTitle><p className="pr-note">Письма поставщика, из которых взяты значения выше.</p></CardHeader><CardContent className="pr-source-references">{proposal.sourceReferences?.map(source => <div key={source.sourceId}><div><strong title={source.sha256 ? `Контрольная сумма: ${source.sha256}` : undefined}>{source.receivedAt ? 'Письмо' : source.sourceId}</strong><span>{source.channel} · {source.receivedAt ? new Date(source.receivedAt).toLocaleString('ru-RU') : '—'}</span></div>{source.negotiationId && <Link to={`/procurement/negotiations/${source.negotiationId}`}>Открыть в переговорах</Link>}{source.text && <details className="pr-source-text"><summary>Показать текст источника</summary><pre className="pr-message-text">{source.text}{source.truncated ? '\n…' : ''}</pre></details>}</div>)}</CardContent></Card>
  </DetailLayout>
}
