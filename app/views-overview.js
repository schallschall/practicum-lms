/*!
 * views-overview.js —— 数据总览组：综合看板 / 学情统计 / 我的学情 / 技能点画像
 * 与 Nest 楼宇运维平台的「综合数据看板」同级：9 指标卡 + 多 ECharts 图表 + 两层视图。
 */
(function(L){
'use strict';
var esc=window.esc,num=window.num,pct=window.pct,fmtDate=window.fmtDate;
var U=L.util,A=L.api,K=L.kpi,P=L.panel,T=L.table,CH=L.chart,AX=L.axisStyle,PAL=L.palette;
function put(h){document.getElementById('view-root').innerHTML=h;}
function head(t,s){return '<div class="sec-t"><i></i>'+esc(t)+' <span>'+esc(s||'')+'</span></div>';}
function axes(extra){return Object.assign(AX(),extra||{});}
function baseOpt(){return {color:PAL,tooltip:{trigger:'axis',axisPointer:{type:'shadow'}},legend:{textStyle:{color:'#4e5969',fontSize:11},top:0}};}
function scopeHint(){var r=L.state.user.role;return r==='ADMIN'?'全校汇总':r==='TEACHER'?'本班数据（服务端二次查授权表）':'本人学情';}

/* ============ 1. 综合数据看板 ============ */
L.views.dashboard=async function(){
  var S=L.state,sum=await A('GET','/analytics/summary'),rows=await A('GET','/analytics/courses'),
      courses=U.visCourses(),trend=await A('GET','/analytics/trend'),skills=await A('GET','/analytics/skills');
  var classes=U.u().role==='ADMIN'?L.data.classes:L.data.classes.filter(c=>U.canClass(c.id));
  var signRate=pct(sum.signedCount,sum.totalSignCount),
      submitRate=pct(sum.submitCount,Math.max(1,sum.submitCount+sum.scoredCount)),
      scores=L.data.taskScores.map(s=>num(s.totalScore)).filter(v=>v>0);
  var kpis='<div class="kpis">'+
    K('课程总数',courses.length,'#165dff',scopeHint(),'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/></svg>')+
    K('覆盖班级',classes.length,'#0fc6c2','按班级归属隔离','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="3.5"/><path d="M4.5 20c.8-4 3.6-6 7.5-6s6.7 2 7.5 6"/></svg>')+
    K('在校学生',L.data.users.filter(u=>u.role==='STUDENT'&&(!classes.length||classes.some(c=>c.id===u.classId))).length,'#722ed1','教务处统一下发','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="8" r="3"/><path d="M3 20c.6-3.4 2.8-5 6-5s5.4 1.6 6 5M17 8h4M19 6v4"/></svg>')+
    K('签到率',signRate+'<small>%</small>','#00b42a','已签到 '+sum.signedCount+' / '+sum.totalSignCount,'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/></svg>')+
    K('作业提交',sum.submitCount,'#ff7d00','过程数据自动汇聚','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 16V4m0 0L8 8m4-4 4 4M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>')+
    K('已批阅',sum.scoredCount,'#165dff','按技能点打分','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/></svg>')+
    K('平均得分',sum.avgScore==null?'-':sum.avgScore,'#f53f3f','满分 100','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 17l5-6 4 3 5-8 4 4M3 21h18"/></svg>')+
    K('实训任务',L.data.practiceTasks.length,'#0fc6c2','实操 / 理论两类','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l8 5v8l-8 5-8-5V8z"/></svg>')+
    K('技能点数',skills.length,'#722ed1','技能点画像维度','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20V11M10 20V5M16 20v-6M21 20H3"/></svg>')+'</div>';
  var classRows=classes.map(c=>{
    var rs=U.visRecords({classId:c.id}),s=U.summary(rs);
    return {id:c.id,className:c.className,majorName:c.majorName,signed:s.signedCount,total:s.totalSignCount,
      rate:pct(s.signedCount,s.totalSignCount),submit:s.submitCount,scored:s.scoredCount,avg:s.avgScore==null?'-':s.avgScore};});
  var recs=U.visRecords(),dist=[0,0,0,0,0];
  scores.forEach(v=>{var i=v>=90?0:v>=80?1:v>=70?2:v>=60?3:4;dist[i]++;});
  var signStat={SIGNED:0,LATE:0,ABSENT:0};recs.filter(r=>r.eventType==='SIGN').forEach(r=>{if(signStat[r.statusFlag]!==undefined)signStat[r.statusFlag]++;});
  put(head('核心指标','KPI · '+scopeHint())+kpis+
   head('数据可视化','ECharts 真实图表 · 筛选联动与 DPR 自适应')+
   '<div class="grid g2">'+
     P('课程学情对比',  '<div class="chart" id="chCourse"></div>','签到人次 / 作业提交 / 平均得分')+
     P('签到状态构成',  '<div class="chart" id="chSign"></div>','已签到 / 迟到 / 缺勤')+
     P('班级签到率',    '<div class="chart" id="chClass"></div>','按班级归属分组聚合')+
     P('成绩分布',      '<div class="chart" id="chScore"></div>','90+ / 80+ / 70+ / 60+ / 60 以下')+
     P('过程数据趋势',  '<div class="chart" id="chTrend"></div>','签到·提交·批阅按日汇总')+
     P('技能点掌握度',  '<div class="chart" id="chSkill"></div>','按技能点平均得分 TOP 10')+
   '</div>'+
   head('两层视图 · 班级明细','总览图表 + 明细表，支持排序与导出')+
   P('',T({id:'dashClass',rows:classRows,size:8,cols:[
      {title:'班级',key:'className'},{title:'专业',key:'majorName'},
      {title:'签到率',key:'rate',render:r=>L.tag(r.rate+'%',r.rate>=90?'tag-green':r.rate>=75?'tag-blue':'tag-orange')},
      {title:'已签到/应到',key:'signed',render:r=>r.signed+' / '+r.total},
      {title:'作业提交',key:'submit'},{title:'已批阅',key:'scored'},
      {title:'平均得分',key:'avg'}]})+
      '<div style="margin-top:12px"><button class="btn sm" onclick="LMS.exportTable(\'dashClass\',\'班级学情明细\')">导出 CSV</button></div>','','np')+
   '<div class="grid g2" style="margin-top:14px">'+
     P('最近动态','<ul class="timeline">'+((L.data.auditLogs||[]).slice(0,6).map(a=>'<li><div class="t">'+esc(a.actor)+' · '+esc(a.action)+'</div><div class="d">'+esc(a.detail)+' · '+fmtDate(a.createdAt)+'</div></li>').join('')||'<li><div class="d">暂无操作记录，登录并发起业务操作后自动留痕</div></li>')+'</ul>')+
     P('业务闭环说明','<div style="font-size:13px;line-height:1.9;color:var(--ui-ink-2)">'+
       '<b>L1</b> 教务处建班、下发学生与班级授权 → <b>L2</b> 教师建课上传指导书/视频/案例 → <b>L3</b> 限时签到、到期补缺勤 → '+
       '<b>L4</b> 实操作业按技能点评分 → <b>L5</b> 过程数据自动聚合学情 → <b>L6</b> 令牌+拦截器+授权表二次校验贯穿全链路。</div>')+
   '</div>');
  var top=rows.slice(0,10);
  CH(document.getElementById('chCourse'),Object.assign(baseOpt(),{
    tooltip:{trigger:'axis',axisPointer:{type:'shadow'}},legend:{data:['签到人次','作业提交','平均得分'],top:0,textStyle:{fontSize:11}},
    xAxis:Object.assign(axes(),{type:'category',data:top.map(r=>r.courseName.length>7?r.courseName.slice(0,7)+'…':r.courseName),axisLabel:{color:'#86909c',fontSize:10,rotate:28}}),
    yAxis:[Object.assign(axes(),{type:'value'}),Object.assign(axes(),{type:'value',max:100,splitLine:{show:false}})],
    series:[{name:'签到人次',type:'bar',data:top.map(r=>r.signedCount),itemStyle:{color:'#165dff',borderRadius:[4,4,0,0]},barMaxWidth:18},
      {name:'作业提交',type:'bar',data:top.map(r=>r.submitCount),itemStyle:{color:'#0fc6c2',borderRadius:[4,4,0,0]},barMaxWidth:18},
      {name:'平均得分',type:'line',yAxisIndex:1,data:top.map(r=>r.avgScore||0),smooth:true,symbolSize:6,lineStyle:{width:2.5,color:'#ff7d00'},itemStyle:{color:'#ff7d00'}}]}));
  CH(document.getElementById('chSign'),{color:['#00b42a','#ff7d00','#f53f3f'],
    tooltip:{trigger:'item',formatter:'{b}: {c} ({d}%)'},legend:{bottom:0,textStyle:{fontSize:11}},
    series:[{type:'pie',radius:['46%','72%'],center:['50%','45%'],avoidLabelOverlap:true,
      itemStyle:{borderColor:'#fff',borderWidth:2,borderRadius:4},
      label:{formatter:'{b}\n{c}',fontSize:11,color:'#4e5969'},
      data:[{name:'已签到',value:signStat.SIGNED},{name:'迟到',value:signStat.LATE},{name:'缺勤',value:signStat.ABSENT}]}]});
  CH(document.getElementById('chClass'),Object.assign(baseOpt(),{
    grid:{left:100,right:32,top:20,bottom:24},legend:{show:false},
    xAxis:Object.assign(axes(),{type:'value',max:100}),
    yAxis:Object.assign(axes(),{type:'category',data:classRows.map(r=>r.className),axisLabel:{color:'#4e5969',fontSize:11}}),
    series:[{type:'bar',data:classRows.map(r=>r.rate),barMaxWidth:16,
      itemStyle:{color:p=>p.value>=90?'#00b42a':p.value>=75?'#165dff':'#ff7d00',borderRadius:[0,4,4,0]},
      label:{show:true,position:'right',formatter:'{c}%',fontSize:11,color:'#4e5969'}}]}));
  CH(document.getElementById('chScore'),Object.assign(baseOpt(),{
    legend:{show:false},xAxis:Object.assign(axes(),{type:'category',data:['90-100','80-89','70-79','60-69','<60']}),
    yAxis:Object.assign(axes(),{type:'value'}),
    series:[{type:'bar',data:dist,barMaxWidth:34,itemStyle:{color:p=>['#00b42a','#165dff','#0fc6c2','#ff7d00','#f53f3f'][p.dataIndex],borderRadius:[4,4,0,0]},
      label:{show:true,position:'top',fontSize:11,color:'#4e5969'}}]}));
  CH(document.getElementById('chTrend'),Object.assign(baseOpt(),{
    legend:{data:['签到','提交','批阅'],top:0,textStyle:{fontSize:11}},
    xAxis:Object.assign(axes(),{type:'category',data:trend.map(t=>t.date.slice(5)),axisLabel:{color:'#86909c',fontSize:10}}),
    yAxis:Object.assign(axes(),{type:'value'}),
    series:[{name:'签到',type:'line',smooth:true,areaStyle:{opacity:.12},data:trend.map(t=>t.sign),lineStyle:{width:2}},
      {name:'提交',type:'line',smooth:true,areaStyle:{opacity:.1},data:trend.map(t=>t.submit),lineStyle:{width:2}},
      {name:'批阅',type:'line',smooth:true,areaStyle:{opacity:.1},data:trend.map(t=>t.score),lineStyle:{width:2}}]}));
  CH(document.getElementById('chSkill'),Object.assign(baseOpt(),{
    grid:{left:90,right:28,top:16,bottom:24},legend:{show:false},
    xAxis:Object.assign(axes(),{type:'value',max:35}),
    yAxis:Object.assign(axes(),{type:'category',data:skills.slice(0,10).reverse().map(s=>s.skill),axisLabel:{color:'#4e5969',fontSize:11}}),
    series:[{type:'bar',data:skills.slice(0,10).reverse().map(s=>s.avg),barMaxWidth:15,
      itemStyle:{color:'#722ed1',borderRadius:[0,4,4,0]},label:{show:true,position:'right',fontSize:11,color:'#4e5969'}}]}));
};

/* ============ 2. 学情统计分析 ============ */
L.views.analytics=async function(){
  var S=L.state,F=S.filters.analytics||(S.filters.analytics={}),courses=U.visCourses(),
      classes=L.data.classes.filter(c=>U.canClass(c.id));
  var qs=[];if(F.courseId)qs.push('courseId='+F.courseId);if(F.classId)qs.push('classId='+F.classId);
  var q=qs.length?'?'+qs.join('&'):'';
  var sum=await A('GET','/analytics/summary'+q),rows=await A('GET','/analytics/courses'),
      trend=await A('GET','/analytics/trend'+q),skills=await A('GET','/analytics/skills'+q);
  if(F.courseId)rows=rows.filter(r=>r.courseId===+F.courseId);
  if(F.classId)rows=rows.filter(r=>r.classId===+F.classId);
  var students=L.data.users.filter(u=>u.role==='STUDENT'&&U.canClass(u.classId));
  if(F.classId)students=students.filter(u=>u.classId===+F.classId);
  var stuRows=students.map(u=>{var rs=L.data.learningRecords.filter(r=>r.studentId===u.id&&(!F.courseId||r.courseId===+F.courseId));
    var s=U.summary(rs);return {id:u.id,realName:u.realName,userNo:u.userNo,className:U.className(u.classId),
      rate:pct(s.signedCount,s.totalSignCount),submit:s.submitCount,scored:s.scoredCount,avg:s.avgScore==null?0:s.avgScore};});
  var clsRows=classes.map(c=>{var rs=U.visRecords({classId:c.id});var s=U.summary(rs);
    return {id:c.id,className:c.className,signed:s.signedCount,total:s.totalSignCount,rate:pct(s.signedCount,s.totalSignCount),
      submit:s.submitCount,avg:s.avgScore==null?0:s.avgScore};});
  put(L.toolbar([
    '<select onchange="LMS.setFilter(\'analytics\',\'courseId\',this.value)"><option value="">全部课程</option>'+courses.map(c=>'<option value="'+c.id+'" '+(F.courseId==c.id?'selected':'')+'>'+esc(c.courseName)+'</option>').join('')+'</select>',
    L.state.user.role==='ADMIN'?'<select onchange="LMS.setFilter(\'analytics\',\'classId\',this.value)"><option value="">全部班级</option>'+classes.map(c=>'<option value="'+c.id+'" '+(F.classId==c.id?'selected':'')+'>'+esc(c.className)+'</option>').join('')+'</select>':'',
    '<button class="btn sm" onclick="LMS.resetFilter(\'analytics\')">重置筛选</button>',
    '<span class="spacer"></span><span class="tag tag-blue">三维：课程 / 班级 / 学生</span>',
    '<button class="btn sm" onclick="LMS.exportTable(\'anaStu\',\'学生学情明细\')">导出明细 CSV</button>'])+
   head('筛选联动指标','口径：learning_record 库端分组聚合，不把明细拉到前端再算')+
   '<div class="grid g6">'+
     '<div class="stat"><div class="l">签到率</div><div class="v">'+(sum.totalSignCount?Math.round(sum.signedCount/sum.totalSignCount*100):0)+'<small>%</small></div></div>'+
     '<div class="stat"><div class="l">应到人次</div><div class="v">'+sum.totalSignCount+'</div></div>'+
     '<div class="stat"><div class="l">已签到</div><div class="v">'+sum.signedCount+'</div></div>'+
     '<div class="stat"><div class="l">作业提交</div><div class="v">'+sum.submitCount+'</div></div>'+
     '<div class="stat"><div class="l">已批阅</div><div class="v">'+sum.scoredCount+'</div></div>'+
     '<div class="stat"><div class="l">平均得分</div><div class="v">'+(sum.avgScore==null?'-':sum.avgScore)+'</div></div></div>'+
   head('两层视图 · 总览图表','课程 / 班级 / 学生 / 趋势 / 技能点')+
   '<div class="grid g2">'+
     P('课程对比',  '<div class="chart" id="anCourse"></div>')+
     P('班级签到率','<div class="chart" id="anClass"></div>')+
     P('过程趋势',  '<div class="chart" id="anTrend"></div>')+
     P('技能点掌握','<div class="chart" id="anSkill"></div>')+
     P('学生平均分分布','<div class="chart" id="anDist"></div>')+
     P('提交 / 批阅对比','<div class="chart" id="anSubmit"></div>')+
   '</div>'+
   head('两层视图 · 学生明细表','支持排序、分页、关键字搜索、CSV 导出')+
   P('',T({id:'anaStu',rows:stuRows,size:10,cols:[
      {title:'姓名',key:'realName'},{title:'学号',key:'userNo'},{title:'班级',key:'className'},
      {title:'签到率',key:'rate',render:r=>L.tag(r.rate+'%',r.rate>=90?'tag-green':r.rate>=75?'tag-blue':'tag-orange')},
      {title:'提交',key:'submit'},{title:'已批阅',key:'scored'},{title:'平均得分',key:'avg'}]}),'','np'));
  var top=rows.slice(0,10);
  CH(document.getElementById('anCourse'),Object.assign(baseOpt(),{
    legend:{data:['签到人次','作业提交'],top:0},xAxis:Object.assign(axes(),{type:'category',data:top.map(r=>r.courseName.slice(0,6)),axisLabel:{fontSize:10,rotate:28,color:'#86909c'}}),
    yAxis:Object.assign(axes(),{type:'value'}),series:[{name:'签到人次',type:'bar',data:top.map(r=>r.signedCount),barMaxWidth:20,itemStyle:{borderRadius:[4,4,0,0]}},
      {name:'作业提交',type:'bar',data:top.map(r=>r.submitCount),barMaxWidth:20,itemStyle:{borderRadius:[4,4,0,0]}}]}));
  CH(document.getElementById('anClass'),Object.assign(baseOpt(),{grid:{left:100,right:30,top:16,bottom:22},legend:{show:false},
    xAxis:Object.assign(axes(),{type:'value',max:100}),yAxis:Object.assign(axes(),{type:'category',data:clsRows.map(r=>r.className),axisLabel:{fontSize:10,color:'#4e5969'}}),
    series:[{type:'bar',data:clsRows.map(r=>r.rate),barMaxWidth:15,itemStyle:{color:'#165dff',borderRadius:[0,4,4,0]},label:{show:true,position:'right',formatter:'{c}%',fontSize:10}}]}));
  CH(document.getElementById('anTrend'),Object.assign(baseOpt(),{legend:{data:['签到','提交','批阅'],top:0},
    xAxis:Object.assign(axes(),{type:'category',data:trend.map(t=>t.date.slice(5)),axisLabel:{fontSize:10,color:'#86909c'}}),
    yAxis:Object.assign(axes(),{type:'value'}),series:[{name:'签到',type:'line',smooth:true,areaStyle:{opacity:.1},data:trend.map(t=>t.sign)},
      {name:'提交',type:'line',smooth:true,data:trend.map(t=>t.submit)},{name:'批阅',type:'line',smooth:true,data:trend.map(t=>t.score)}]}));
  CH(document.getElementById('anSkill'),{color:PAL,tooltip:{trigger:'axis'},
    radar:{indicator:skills.slice(0,8).map(s=>({name:s.skill,max:35})),radius:'66%',axisName:{color:'#4e5969',fontSize:10},
      splitLine:{lineStyle:{color:'#e5e8ef'}},splitArea:{areaStyle:{color:['#fff','#f7f8fa']}},axisLine:{lineStyle:{color:'#e5e8ef'}}},
    series:[{type:'radar',data:[{value:skills.slice(0,8).map(s=>s.avg),name:'技能点平均分',areaStyle:{opacity:.22},lineStyle:{width:2}}]}]});
  var bins=[0,0,0,0,0];stuRows.forEach(r=>{var v=r.avg,i=v>=90?0:v>=80?1:v>=70?2:v>=60?3:4;bins[i]++;});
  CH(document.getElementById('anDist'),Object.assign(baseOpt(),{legend:{show:false},
    xAxis:Object.assign(axes(),{type:'category',data:['90+','80+','70+','60+','<60']}),yAxis:Object.assign(axes(),{type:'value'}),
    series:[{type:'bar',data:bins,barMaxWidth:34,itemStyle:{color:p=>PAL[p.dataIndex],borderRadius:[4,4,0,0]},label:{show:true,position:'top',fontSize:11}}]}));
  CH(document.getElementById('anSubmit'),Object.assign(baseOpt(),{legend:{data:['提交','已批阅'],top:0},
    xAxis:Object.assign(axes(),{type:'category',data:top.map(r=>r.courseName.slice(0,5)),axisLabel:{fontSize:10,color:'#86909c'}}),yAxis:Object.assign(axes(),{type:'value'}),
    series:[{name:'提交',type:'bar',stack:'a',data:top.map(r=>r.submitCount),barMaxWidth:24,itemStyle:{color:'#165dff'}},
      {name:'已批阅',type:'bar',stack:'a',data:top.map(r=>r.scoredCount),barMaxWidth:24,itemStyle:{color:'#00b42a',borderRadius:[4,4,0,0]}}]}));
};
L.setFilter=(ns,k,v)=>{var F=L.state.filters[ns]=L.state.filters[ns]||{};F[k]=v||null;L.state.page={};L.render();};
L.resetFilter=ns=>{L.state.filters[ns]={};L.state.page={};L.render();};

/* ============ 3. 我的学情 ============ */
L.views.mylearning=async function(){
  var S=L.state,role=S.user.role;
  if(role!=='STUDENT'){
    var students=L.data.users.filter(u=>u.role==='STUDENT'&&U.canClass(u.classId));
    var pick=S.filters.student||(S.filters.student=students.length?students[0].id:null);
    var p=await A('GET','/analytics/student?studentId='+pick),sk=await A('GET','/analytics/skills?studentId='+pick);
    put(L.toolbar(['<select onchange="LMS.state.filters.student=+this.value;LMS.render()">'+students.map(u=>'<option value="'+u.id+'" '+(pick==u.id?'selected':'')+'>'+esc(u.realName)+' · '+esc(U.className(u.classId))+'</option>').join('')+'</select>',
      '<span class="tag tag-blue">教师 / 管理员可查看权限范围内学生画像</span>'])+studentBody(p,sk));
    initMyCharts(p,sk);
    return;
  }
  var p=await A('GET','/analytics/student'),sk=await A('GET','/analytics/skills');
  put(studentBody(p,sk));initMyCharts(p,sk);
};
function studentBody(p,sk){
  var recent=p.scores||[],cal=p.calendar||[],trend=p.trend||[];
  var signed=cal.filter(c=>c.signed).length,late=cal.filter(c=>c.late).length,absent=cal.filter(c=>c.absent).length;
  var kp='<div class="kpis">'+
    K('我的签到率',pct(p.signedCount,p.totalSignCount)+'<small>%</small>','#00b42a','已签到 '+p.signedCount+' / '+p.totalSignCount)+
    K('作业提交',p.submitCount,'#165dff','含覆盖提交')+
    K('已批阅',p.scoredCount,'#722ed1','按技能点评分')+
    K('平均得分',p.avgScore==null?'-':p.avgScore,'#ff7d00','满分 100')+'</div>';
  var calHtml='<div style="display:flex;flex-wrap:wrap;gap:5px">'+cal.slice(-42).map(c=>{
    var col=c.absent?'#f53f3f':c.late?'#ff7d00':c.signed?'#00b42a':'#e5e8ef';
    return '<div title="'+esc(c.date)+' 签到:'+(c.signed?'已签到':c.late?'迟到':c.absent?'缺勤':'无记录')+' 提交:'+c.submit+'" style="width:22px;height:22px;border-radius:5px;background:'+col+';opacity:.9"></div>';
  }).join('')+'</div><div style="margin-top:10px;font-size:12px;color:var(--ui-ink-3)">近 42 个有记录日期：'+
    L.tag('已签到 '+signed,'tag-green')+' '+L.tag('迟到 '+late,'tag-orange')+' '+L.tag('缺勤 '+absent,'tag-red')+'</div>';
  return head('个人核心指标',esc(p.studentName)+' · 过程数据自动生成')+kp+
    head('成长轨迹','成绩曲线 / 签到日历 / 技能雷达 / 过程趋势')+
    '<div class="grid g2">'+
      P('成绩曲线','<div class="chart" id="myScore"></div>','每次批阅得分')+
      P('签到日历',calHtml,'绿=已签到 橙=迟到 红=缺勤')+
      P('技能点雷达','<div class="chart" id="myRadar"></div>','各技能点平均得分')+
      P('过程趋势','<div class="chart" id="myTrend"></div>','签到 / 提交 / 批阅按日')+
    '</div>'+
    head('最近记录','学习过程记录明细，统计口径由此自动得出')+
    P('',T({id:'myRec',size:10,rows:(L.data.learningRecords||[]).filter(r=>r.studentId===(L.state.filters.student||L.state.user.id))
      .map(r=>({id:r.id,date:fmtDate(r.createdAt),type:{SIGN:'签到',SUBMIT:'提交',SCORE:'评分'}[r.eventType],
        status:r.statusFlag,course:U.courseName(r.courseId),score:r.scoreValue==null?'-':r.scoreValue})),
      cols:[{title:'时间',key:'date',cls:'tm'},{title:'事件',key:'type'},{title:'状态',key:'status'},
        {title:'课程',key:'course'},{title:'得分',key:'score'}]}),'','np');
}
function initMyCharts(p,sk){
  var recent=p.scores||[],trend=p.trend||[];
  CH(document.getElementById('myScore'),Object.assign(baseOpt(),{legend:{show:false},
    xAxis:Object.assign(axes(),{type:'category',data:recent.map((r,i)=>'第'+(i+1)+'次'),axisLabel:{fontSize:10,color:'#86909c'}}),
    yAxis:Object.assign(axes(),{type:'value',max:100}),
    series:[{type:'line',smooth:true,data:recent.map(r=>r.value),symbolSize:7,lineStyle:{width:2.5,color:'#165dff'},
      areaStyle:{color:{type:'linear',x:0,y:0,x2:0,y2:1,colorStops:[{offset:0,color:'rgba(22,93,255,.28)'},{offset:1,color:'rgba(22,93,255,.02)'}]}},
      markLine:{silent:true,data:[{type:'average',name:'平均'}],lineStyle:{type:'dashed',color:'#ff7d00'},label:{formatter:'平均 {c}'}}}]}));
  var s8=sk.slice(0,8);
  CH(document.getElementById('myRadar'),{color:['#165dff'],tooltip:{},
    radar:{indicator:s8.map(s=>({name:s.skill,max:35})),radius:'66%',axisName:{color:'#4e5969',fontSize:10},
      splitLine:{lineStyle:{color:'#e5e8ef'}},splitArea:{areaStyle:{color:['#fff','#f7f8fa']}},axisLine:{lineStyle:{color:'#e5e8ef'}}},
    series:[{type:'radar',data:[{value:s8.map(s=>s.avg),name:'技能点',areaStyle:{opacity:.25},lineStyle:{width:2}}]}]});
  CH(document.getElementById('myTrend'),Object.assign(baseOpt(),{legend:{data:['签到','提交','批阅'],top:0},
    xAxis:Object.assign(axes(),{type:'category',data:trend.map(t=>t.date.slice(5)),axisLabel:{fontSize:10,color:'#86909c'}}),
    yAxis:Object.assign(axes(),{type:'value'}),series:[{name:'签到',type:'line',smooth:true,areaStyle:{opacity:.1},data:trend.map(t=>t.sign)},
      {name:'提交',type:'line',smooth:true,data:trend.map(t=>t.submit)},{name:'批阅',type:'line',smooth:true,data:trend.map(t=>t.score)}]}));
}

/* ============ 4. 技能点画像 ============ */
L.views.skills=async function(){
  var F=L.state.filters.skills||(L.state.filters.skills={}),courses=U.visCourses(),q=F.courseId?'?courseId='+F.courseId:'';
  var sk=await A('GET','/analytics/skills'+q),tasks=L.data.practiceTasks.filter(t=>t.skillPoints&&(!F.courseId||t.courseId===+F.courseId)&&U.canClass(t.classId));
  var pts={};tasks.forEach(t=>t.skillPoints.split(',').forEach(k=>{pts[k]=(pts[k]||0)+1;}));
  var rows=sk.map(s=>Object.assign({},s,{tasks:pts[s.skill]||0,level:s.avg>=28?'熟练':s.avg>=22?'合格':'待提升'}));
  put(L.toolbar(['<select onchange="LMS.setFilter(\'skills\',\'courseId\',this.value)"><option value="">全部课程</option>'+
      courses.map(c=>'<option value="'+c.id+'" '+(F.courseId==c.id?'selected':'')+'>'+esc(c.courseName)+'</option>').join('')+'</select>',
      '<span class="spacer"></span><span class="tag tag-purple">技能点 '+sk.length+' 项</span>',
      '<button class="btn sm" onclick="LMS.exportTable(\'skillTbl\',\'技能点掌握度\')">导出 CSV</button>'])+
   head('技能点掌握度','实操作业按技能点打分，取各技能点平均得分')+
   '<div class="grid g2">'+P('技能点雷达','<div class="chart" id="skRadar"></div>')+
     P('掌握度排行','<div class="chart" id="skBar"></div>')+'</div>'+
   head('技能点明细','任务覆盖数 · 平均得分 · 掌握等级')+
   P('',T({id:'skillTbl',rows:rows,size:12,cols:[
     {title:'技能点',key:'skill'},{title:'覆盖任务数',key:'tasks'},{title:'评分次数',key:'cnt'},
     {title:'平均得分',key:'avg',render:r=>'<div style="display:flex;align-items:center;gap:8px"><div class="bar" style="width:70px"><i style="width:'+Math.min(100,r.avg/35*100)+'%"></i></div>'+r.avg+'</div>'},
     {title:'掌握等级',key:'level',render:r=>L.tag(r.level,r.level==='熟练'?'tag-green':r.level==='合格'?'tag-blue':'tag-orange')}]}),'','np'));
  var s8=sk.slice(0,8);
  CH(document.getElementById('skRadar'),{color:['#722ed1'],tooltip:{},
    radar:{indicator:s8.map(s=>({name:s.skill,max:35})),radius:'66%',axisName:{color:'#4e5969',fontSize:10},
      splitLine:{lineStyle:{color:'#e5e8ef'}},splitArea:{areaStyle:{color:['#fff','#f7f8fa']}},axisLine:{lineStyle:{color:'#e5e8ef'}}},
    series:[{type:'radar',data:[{value:s8.map(s=>s.avg),name:'平均得分',areaStyle:{opacity:.25},lineStyle:{width:2}}]}]});
  CH(document.getElementById('skBar'),Object.assign(baseOpt(),{grid:{left:90,right:32,top:16,bottom:22},legend:{show:false},
    xAxis:Object.assign(axes(),{type:'value',max:35}),yAxis:Object.assign(axes(),{type:'category',data:sk.slice(0,10).reverse().map(s=>s.skill),axisLabel:{fontSize:11,color:'#4e5969'}}),
    series:[{type:'bar',data:sk.slice(0,10).reverse().map(s=>s.avg),barMaxWidth:15,
      itemStyle:{color:p=>p.value>=28?'#00b42a':p.value>=22?'#165dff':'#ff7d00',borderRadius:[0,4,4,0]},label:{show:true,position:'right',fontSize:11}}]}));
};
})(window.LMS);
