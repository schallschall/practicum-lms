/*!
 * common.js —— 实训云全站共用基础工具（项目自有代码，无第三方依赖）
 * 与 Nest 楼宇运维平台的 common.js 同款约定：唯一实现、动态文本必转义、
 * 状态码转成用户能看懂的提示，避免页面出现 "HTTP 401" 一类技术信息。
 */
(function(root){
'use strict';
function esc(v){
  return (v===null||v===undefined?'':String(v)).replace(/[&<>"']/g,function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
  });
}
function fmtBytes(n){n=Number(n)||0;return n>1048576?(n/1048576).toFixed(1)+'MB':Math.max(1,Math.round(n/1024))+'KB';}
function httpError(r,fallback){
  var s=typeof r==='number'?r:(r&&r.status)||0;
  var t={400:'提交的内容有误，请检查后重试',401:'登录已失效，请重新登录',403:'没有执行此操作的权限',
    404:'内容不存在或已被删除',413:'文件过大，请压缩后重试',415:'不支持的文件类型',
    429:'操作过于频繁，请稍后再试',500:'服务暂时不可用，请稍后重试',502:'存储服务暂时不可用，请稍后重试',503:'服务暂时不可用，请稍后重试'};
  return t[s]||fallback||(s?'请求未成功，请稍后重试':'网络连接异常，请检查网络');
}
function fmtDate(s,fmt){
  if(!s)return '-';var d=new Date(String(s).replace(/-/g,'/'));if(isNaN(d))return String(s);
  var p=n=>(n<10?'0':'')+n;
  if(fmt==='date')return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());
  if(fmt==='time')return p(d.getHours())+':'+p(d.getMinutes());
  return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes());
}
function debounce(fn,ms){var t;return function(){var a=arguments,c=this;clearTimeout(t);t=setTimeout(()=>fn.apply(c,a),ms||200);};}
function downloadCSV(filename,headers,rows){
  var q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
  var csv='\ufeff'+[headers.map(q).join(',')].concat(rows.map(r=>r.map(q).join(','))).join('\r\n');
  var b=new Blob([csv],{type:'text/csv;charset=utf-8'}),u=URL.createObjectURL(b),a=document.createElement('a');
  a.href=u;a.download=filename;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(u);a.remove();},0);
}
function num(v,d){var n=Number(v);return isNaN(n)?(d===undefined?0:d):n;}
function pct(a,b){return b?Math.round(a/b*100):0;}
root.esc=esc;root.fmtBytes=fmtBytes;root.httpError=httpError;root.fmtDate=fmtDate;
root.debounce=debounce;root.downloadCSV=downloadCSV;root.num=num;root.pct=pct;
})(window);
