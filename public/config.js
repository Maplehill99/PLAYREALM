// The only file to edit when setting up payments.
// 设置付款时只需要改这个文件。
window.PLAYREALM = {
  // true  = draft: shows the draft bar / 初稿模式，页面顶部显示提示条
  // false = live site / 正式上线
  draft: true,

  // Stripe payment link for the $3.99 monthly plan, e.g. 'https://buy.stripe.com/...'
  stripePaymentLink: '',

  // Stripe customer portal login link, e.g. 'https://billing.stripe.com/p/login/...'
  stripePortalLink: '',

  // Address shown on the site for member questions / 客服邮箱
  supportEmail: 'info@aimpressive.com',

  // Legal name of the company that sells the membership / 收款公司的正式名称
  companyName: 'AIMPRESSIVE INC',

  // Site colours / 网站配色: 'orange' 橙灰, 'blue' 深蓝珊瑚, 'plum' 莓紫粉, 'white' 白底苹果红
  look: 'orange'
}
