/** The procurement section as the platform knows it: a menu item that opens
 * the procurement app (conf.procurementApp) and the permission that shows it.
 * The workspace itself lives in that app, not in this build.
 *
 * @type {import('./contracts').SelfdevExtension} */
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
