/** @type {import('../registry/contracts').SelfdevExtension} */
const manifest = {
  id: 'procurement',
  title: 'Закупки',
  apiVersion: 1,
  requiredPermissions: ['CARD_READ'],
  navigation: [{
    id: 'procurement',
    label: 'Закупки',
    path: '/procurement',
    icon: 'shopping basket',
  }],
  routes: [{ path: '/procurement/*', component: null }],
  commands: [{
    id: 'procurement.open-agent-conversation',
    label: 'Спросить агента закупок',
    requiredPermissions: ['CARD_READ'],
  }],
}

export default manifest
