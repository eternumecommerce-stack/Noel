// /pixel.js: liga o pixel da Meta e do TikTok se houver ID; senão é só um stub.
// Uso: alomPixel('Purchase', {value, currency}, 'ID-unico').
import { obterConfig } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export async function GET() {
  const config = await obterConfig();
  const meta = config.META_PIXEL_ID, tt = config.TIKTOK_PIXEL_ID;
  let js = "'use strict';\n";
  if (meta) js += `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${meta}');fbq('track','PageView');\n`;
  if (tt) js += `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"];ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.load=function(e){var n="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{};ttq._i[e]=[];ttq._u=n;var s=d.createElement("script");s.async=!0;s.src=n+"?sdkid="+e+"&lib="+t;var a=d.getElementsByTagName("script")[0];a.parentNode.insertBefore(s,a)};ttq.load('${tt}');ttq.page()}(window,document,'ttq');\n`;
  js += `window.alomPixel=function(evento,dados,id){try{${meta ? "window.fbq&&fbq('track',evento,dados||{},id?{eventID:id}:{});" : ''}${tt ? "var m={InitiateCheckout:'InitiateCheckout',Purchase:'CompletePayment',ViewContent:'ViewContent',AddPaymentInfo:'AddPaymentInfo',Lead:'SubmitForm'};window.ttq&&ttq.track(m[evento]||evento,Object.assign({content_type:'product'},dados||{}),id?{event_id:id}:{});" : ''}}catch(e){}};\n`;
  return new Response(js, { headers: { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache' } });
}
