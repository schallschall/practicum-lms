/*!
 * views-business.js —— 教学业务组：课程资源 / 课程详情 / 课堂签到 / 实操作业 / 提交评分 / 成绩册
 */
(function(L){
'use strict';
var esc=window.esc,fmtBytes=window.fmtBytes,fmtDate=window.fmtDate,num=window.num,pct=window.pct;
var U=L.util,A=L.api,K=L.kpi,P=L.panel,T=L.table,CH=L.chart,AX=L.axisStyle,PAL=L.palette;
var RT={GUIDE:'实训指导书',VIDEO:'演示视频',CASE:'案例素材',OTHER:'其他'};
var SS={SIGNED:['已签到','tag-green'],LATE:['迟到','tag-orange'],ABSENT:['缺勤','tag-red']};
function put(h){document.getElementById('view-root').innerHTML=h;}
function head(t,s){return '<div class="sec-t"><i></i>'+esc(t)+' <span>'+esc(s||'')+'</span></div>';}
function axes(e){return Object.assign(AX(),e||{});}
function initCourse(){var cs=U.visCourses();if(!L.state.courseId||!cs.some(c=>c.id===L.state.courseId))L.state.courseId=cs.length?cs[0].id:null;}
L.pickCourse=v=>{L.state.courseId=+v;L.render();};
function cSelect(){return '<select onchange="LMS.pickCourse(this.value)">'+U.visCourses().map(c=>'<option value="'+c.id+'" '+(L.state.courseId===c.id?'selected':'')+'>'+esc(c.courseName)+' · '+esc(U.className(c.classId))+'</option>').join('')+'</select>';}
function downloadRes(id){if(L.isOnline())window.open('/api/courses/resources/'+id+'/download','_blank');
  else{var r=L.data.resources.find(x=>x.id===id);L.toast('演示文件：'+(r?r.originalName:'资源')+'（离线模式不产生真实文件）');}}

/* ============ 课程资源 ============ */
L.views.courses=async function(){
  initCourse();var S=L.state,F=S.filters.courses||(S.filters.courses={});
  if(!S.courseId){put('<div class="empty">当前角色无可见课程</div>');return;}
  var rs=await A('GET','/courses/'+S.courseId+'/resources'+(F.type?'?type='+F.type:''));
  var co=U.courseOf(S.courseId),stat={};rs.forEach(r=>stat[r.resourceType]=(stat[r.resourceType]||0)+1);
  put(L.toolbar([cSelect(),'<select onchange="LMS.state.filters.courses=Object.assign({},LMS.state.filters.courses,{type:this.value});LMS.render()"><option value="">全部类型</option>'+
      Object.keys(RT).map(k=>'<option value="'+k+'" '+(F.type===k?'selected':'')+'>'+RT[k]+'</option>').join('')+'</select>',
      '<span class="spacer"></span>',
      L.state.user.role==='TEACHER'?'<button class="btn pri" onclick="LMS.uploadForm()">上传资源</button>':'',
      '<button class="btn sm" onclick="LMS.exportTable(\'resTbl\',\'课程资源清单\')">导出清单</button>'])+
   head('资源概览',esc(co?co.courseName:'')+' · 文件本体落盘，库中只存相对路径与元信息')+
   '<div class="grid g4">'+Object.keys(RT).map((k,i)=>'<div class="stat"><div class="l">'+RT[k]+'</div><div class="v">'+ (stat[k]||0)+'<small>个</small></div></div>').join('')+'</div>'+
   head('资源明细','下载走带参业务接口，服务端先校验文件所属课程班级与当前用户关系（L6 文件权限）')+
   P('',T({id:'resTbl',rows:rs,size:10,cols:[
     {title:'资源标题',key:'title'},{title:'类型',key:'resourceType',render:r=>L.tag(RT[r.resourceType]||r.resourceType,'tag-blue')},
     {title:'原始文件名',key:'originalName'},{title:'大小',key:'fileSize',render:r=>fmtBytes(r.fileSize)},
     {title:'上传人',key:'uploadedBy',render:r=>esc(U.userName(r.uploadedBy))},
     {title:'上传时间',key:'createdAt',cls:'tm',render:r=>fmtDate(r.createdAt)},
     {title:'操作',key:'id',render:r=>'<button class="link-btn" onclick="LMS.downloadRes('+r.id+')">下载</button> <button class="link-btn" onclick="LMS.resDetail('+r.id+')">详情</button>'}]}),'','np'));
};
L.downloadRes=downloadRes;
L.resDetail=id=>{var r=L.data.resources.find(x=>x.id===id);if(!r)return;
  L.showModal('资源详情',
    '<div class="grid g2"><div class="field"><label>资源标题</label><input value="'+esc(r.title)+'" readonly></div>'+
    '<div class="field"><label>资源类型</label><input value="'+esc(RT[r.resourceType]||r.resourceType)+'" readonly></div>'+
    '<div class="field"><label>原始文件名</label><input value="'+esc(r.originalName)+'" readonly></div>'+
    '<div class="field"><label>文件大小</label><input value="'+esc(fmtBytes(r.fileSize))+'" readonly></div>'+
    '<div class="field"><label>存储相对路径（UUID 重命名）</label><input value="'+esc(r.relativePath)+'" readonly></div>'+
    '<div class="field"><label>上传人 / 时间</label><input value="'+esc(U.userName(r.uploadedBy))+' · '+esc(fmtDate(r.createdAt))+'" readonly></div></div>'+
    '<div style="font-size:12px;color:var(--ui-ink-3);line-height:1.8">服务端不暴露物理路径；下载接口先解析资源所属课程 → 校验班级归属与当前用户关系 → 再以 Content-Disposition 返回。</div>',
    '<button class="btn" onclick="LMS.closeModal()">关闭</button><button class="btn pri" onclick="LMS.closeModal();LMS.downloadRes('+r.id+')">下载文件</button>');
};
L.uploadForm=()=>{
  L.showModal('上传课程资源','<div class="field"><label>资源标题</label><input id="up-title" value="数控车床对刀操作演示"></div>'+
    '<div class="grid g2"><div class="field"><label>资源类型</label><select id="up-type"><option value="GUIDE">实训指导书</option><option value="VIDEO">演示视频</option><option value="CASE">案例素材</option><option value="OTHER">其他</option></select></div>'+
    '<div class="field"><label>附件文件名</label><input id="up-file" value="对刀演示.mp4"></div></div>'+
    '<div class="file-pick"><label class="file-btn" for="up-real">选择文件</label><input class="file-input" id="up-real" type="file" onchange="document.getElementById(\'up-file\').value=this.files[0]?this.files[0].name:\'\'"><span class="file-name">支持 pdf/doc/mp4/dwg/zip 等白名单扩展名，≤50MB</span></div>',
    '<button class="btn" onclick="LMS.closeModal()">取消</button><button class="btn pri" onclick="LMS.doUpload()">上传</button>');
};
L.doUpload=async()=>{try{await A('POST','/courses/'+L.state.courseId+'/resources',{
    title:document.getElementById('up-title').value,resourceType:document.getElementById('up-type').value,
    originalName:document.getElementById('up-file').value});
  L.closeModal();L.toast('资源上传成功','ok');L.render();}catch(e){L.toast(e.message,'err');}};

/* ============ 课程详情 ============ */
L.views.course=async function(){
  initCourse();var id=L.state.courseId;if(!id){put('<div class="empty">当前角色无可见课程</div>');return;}
  var c=await A('GET','/courses/'+id),rs=await A('GET','/courses/'+id+'/resources'),
      signs=await A('GET','/signs?courseId='+id),tasks=await A('GET','/tasks?courseId='+id);
  var recs=U.visRecords({courseId:id}),sum=U.summary(recs);
  put(L.toolbar([cSelect(),'<span class="spacer"></span><span class="tag tag-blue">L2 课程与资源线</span>'])+
   head('课程信息',esc(c.courseCode||''))+
   '<div class="grid g4">'+
     '<div class="stat"><div class="l">课程名称</div><div style="font-size:15px;font-weight:600;margin-top:6px">'+esc(c.courseName)+'</div></div>'+
     '<div class="stat"><div class="l">授课班级</div><div style="font-size:15px;font-weight:600;margin-top:6px">'+esc(U.className(c.classId))+'</div></div>'+
     '<div class="stat"><div class="l">授课教师</div><div style="font-size:15px;font-weight:600;margin-top:6px">'+esc(U.userName(c.teacherId))+'</div></div>'+
     '<div class="stat"><div class="l">学期 / 状态</div><div style="font-size:15px;font-weight:600;margin-top:6px">'+esc(c.semester)+' · '+L.tag(c.status?'进行中':'已结课','tag-green')+'</div></div></div>'+
   '<div style="font-size:13px;color:var(--ui-ink-2);line-height:1.9;margin:12px 0">'+esc(c.description||'')+'</div>'+
   head('课程指标','过程数据自动汇聚')+
   '<div class="kpis">'+K('资源数',rs.length,'#165dff')+K('签到任务',signs.length,'#00b42a')+
     K('作业数',tasks.length,'#ff7d00')+K('签到率',pct(sum.signedCount,sum.totalSignCount)+'<small>%</small>','#0fc6c2')+
     K('平均得分',sum.avgScore==null?'-':sum.avgScore,'#722ed1')+'</div>'+
   '<div class="grid g2">'+P('签到任务','<ul class="timeline">'+signs.slice(0,6).map(s=>'<li><div class="t">'+esc(s.title)+'</div><div class="d">'+esc(fmtDate(s.startTime))+' · '+L.tag(s.status==='OPEN'?'进行中':'已结束',s.status==='OPEN'?'tag-green':'')+'</div></li>').join('')+'</ul>')+
     P('实操作业','<ul class="timeline">'+tasks.slice(0,6).map(t=>'<li><div class="t">'+esc(t.title)+'</div><div class="d">'+esc(t.skillPoints||'理论作业')+' · 截止 '+esc(fmtDate(t.deadlineTime))+'</div></li>').join('')+'</ul>')+'</div>');
};

/* ============ 课堂签到 ============ */
L.views.sign=async function(){
  initCourse();var S=L.state;if(!S.courseId){put('<div class="empty">当前角色无可见课程</div>');return;}
  var signs=await A('GET','/signs?courseId='+S.courseId),role=S.user.role;
  var open=signs.filter(s=>s.status==='OPEN').length;
  put(L.toolbar([cSelect(),role==='TEACHER'?'<button class="btn pri" onclick="LMS.publishSign()">发起 5 分钟签到</button>':'',
    '<span class="spacer"></span><span class="tag tag-green">进行中 '+open+'</span><span class="tag tag-blue">共 '+signs.length+' 次</span>',
    '<button class="btn sm" onclick="LMS.exportTable(\'signTbl\',\'签到任务清单\')">导出 CSV</button>'])+
   head('签到任务','默认 5 分钟有效时长，有效期结束后定时任务批量补缺勤')+
   P('',T({id:'signTbl',rows:signs,size:10,cols:[
     {title:'签到主题',key:'title'},{title:'开始时间',key:'startTime',cls:'tm',render:r=>fmtDate(r.startTime)},
     {title:'截止时间',key:'deadlineTime',cls:'tm',render:r=>fmtDate(r.deadlineTime)},
     {title:'状态',key:'status',render:r=>L.tag(r.status==='OPEN'?'进行中':'已结束',r.status==='OPEN'?'tag-green':'')},
     {title:'操作',key:'id',render:r=>(role==='STUDENT'&&r.status==='OPEN'?'<button class="btn success sm" onclick="LMS.checkin('+r.id+')">立即签到</button> ':'')+
       (role!=='STUDENT'?'<button class="link-btn" onclick="LMS.signRecords('+r.id+')">查看名单</button>':'')+
       (role==='TEACHER'&&r.status==='OPEN'?' <button class="link-btn" onclick="LMS.settle('+r.id+')">补缺勤</button>':'')}]}),'','np'));
};
L.publishSign=async()=>{try{await A('POST','/signs',{courseId:L.state.courseId,title:'随堂实训签到',durationMinutes:5,lateGraceMinutes:2});
  L.toast('签到已发起','ok');L.render();}catch(e){L.toast(e.message,'err');}};
L.checkin=async id=>{try{await A('POST','/signs/'+id+'/checkin',{});L.toast('签到成功，学情统计已自动更新','ok');L.render();}catch(e){L.toast(e.message,'err');}};
L.settle=async id=>{try{var r=await A('POST','/signs/'+id+'/settle',{});L.toast('已批量补缺勤 '+(r.added||0)+' 人','ok');L.render();}catch(e){L.toast(e.message,'err');}};
L.signRecords=async id=>{
  try{var rs=await A('GET','/signs/'+id+'/records'),st=L.data.signTasks.find(s=>s.id===id)||{};
    var body=T({id:'recTbl',rows:rs,size:20,cols:[
      {title:'学号',key:'studentId',render:r=>esc(U.userNo(r.studentId))},
      {title:'姓名',key:'studentId',render:r=>esc(U.userName(r.studentId))},
      {title:'状态',key:'signStatus',render:r=>{var s=SS[r.signStatus]||[r.signStatus,''];return L.tag(s[0],s[1]);}},
      {title:'签到时间',key:'signedAt',cls:'tm',render:r=>r.signedAt?fmtDate(r.signedAt):'-'}]});
    var sig=rs.filter(r=>r.signStatus==='SIGNED').length,late=rs.filter(r=>r.signStatus==='LATE').length,abs=rs.filter(r=>r.signStatus==='ABSENT').length;
    L.showModal('签到名单 · '+esc(st.title||''),
      '<div class="grid g3" style="margin-bottom:14px"><div class="stat"><div class="l">已签到</div><div class="v">'+sig+'</div></div>'+
      '<div class="stat"><div class="l">迟到</div><div class="v">'+late+'</div></div><div class="stat"><div class="l">缺勤</div><div class="v">'+abs+'</div></div></div>'+body,
      '<button class="btn" onclick="LMS.closeModal()">关闭</button><button class="btn pri" onclick="LMS.exportTable(\'recTbl\',\'签到名单\');LMS.closeModal()">导出名单 CSV</button>',true);
  }catch(e){L.toast(e.message,'err');}
};

/* ============ 实操作业 ============ */
L.views.tasks=async function(){
  initCourse();var S=L.state;if(!S.courseId){put('<div class="empty">当前角色无可见课程</div>');return;}
  var ts=await A('GET','/tasks?courseId='+S.courseId),role=S.user.role;
  var subs=await Promise.all(ts.map(t=>A('GET','/tasks/'+t.id+'/submits').catch(()=>[])));
  var rows=ts.map((t,i)=>Object.assign({},t,{subCount:subs[i].length,
    reviewed:subs[i].filter(s=>s.reviewStatus==='REVIEWED').length}));
  put(L.toolbar([cSelect(),role==='TEACHER'?'<button class="btn pri" onclick="LMS.newTask()">发布实操作业</button>':'',
    '<span class="spacer"></span><span class="tag tag-blue">共 '+ts.length+' 个任务</span>',
    '<button class="btn sm" onclick="LMS.exportTable(\'taskTbl\',\'实操作业清单\')">导出 CSV</button>'])+
   head('实操作业任务','实操须填技能点、是否必须附件、截止时间；允许覆盖一次，超时标逾期')+
   P('',T({id:'taskTbl',rows:rows,size:10,cols:[
     {title:'作业编号',key:'taskCode'},{title:'标题',key:'title'},
     {title:'类型',key:'taskType',render:r=>L.tag(r.taskType==='PRACTICE'?'实操':'理论',r.taskType==='PRACTICE'?'tag-blue':'tag-purple')},
     {title:'技能点',key:'skillPoints',render:r=>esc(r.skillPoints||'-')},
     {title:'截止时间',key:'deadlineTime',cls:'tm',render:r=>fmtDate(r.deadlineTime)},
     {title:'提交 / 已批阅',key:'subCount',render:r=>r.subCount+' / '+r.reviewed},
     {title:'操作',key:'id',render:r=>'<button class="link-btn" onclick="LMS.submits('+r.id+')">提交与评分</button>'}]}),'','np'));
};
L.newTask=()=>{
  L.showModal('发布实操作业','<div class="field"><label>作业标题</label><input id="nt-title" value="阶梯轴数控车削工艺与图纸提交"></div>'+
    '<div class="grid g2"><div class="field"><label>作业类型</label><select id="nt-type"><option value="PRACTICE">实操</option><option value="THEORY">理论</option></select></div>'+
    '<div class="field"><label>截止时间</label><input id="nt-dl" value="2027-01-15 23:59:59"></div></div>'+
    '<div class="field"><label>技能点（逗号分隔，实操必填）</label><input id="nt-sp" value="图纸识读,刀具补偿,尺寸检验"></div>'+
    '<div class="field"><label>作业要求</label><textarea id="nt-desc" rows="3">上传阶梯轴 CAD 图纸与加工程序文件，按技能点评分。</textarea></div>',
    '<button class="btn" onclick="LMS.closeModal()">取消</button><button class="btn pri" onclick="LMS.createTask()">发布</button>');
};
L.createTask=async()=>{try{await A('POST','/tasks',{courseId:L.state.courseId,title:document.getElementById('nt-title').value,
    taskType:document.getElementById('nt-type').value,skillPoints:document.getElementById('nt-sp').value,
    requireAttachment:1,description:document.getElementById('nt-desc').value,deadlineTime:document.getElementById('nt-dl').value});
  L.closeModal();L.toast('作业已发布','ok');L.render();}catch(e){L.toast(e.message,'err');}};

/* ============ 提交与评分 ============ */
L.views.submits=async function(){
  initCourse();var S=L.state;if(!S.courseId){put('<div class="empty">当前角色无可见课程</div>');return;}
  var ts=await A('GET','/tasks?courseId='+S.courseId);
  if(!ts.length){put('<div class="empty">该课程暂无作业</div>');return;}
  if(!ts.some(t=>t.id===S.taskId))S.taskId=ts[0].id;
  var rows=await A('GET','/tasks/'+S.taskId+'/submits'),t=ts.find(x=>x.id===S.taskId);
  var withScore=rows.map(s=>Object.assign({},s,{score:s.score==null?'-':s.score}));
  put(L.toolbar([cSelect(),'<select onchange="LMS.state.taskId=+this.value;LMS.render()">'+ts.map(x=>'<option value="'+x.id+'" '+(S.taskId===x.id?'selected':'')+'>'+esc(x.title)+'</option>').join('')+'</select>',
    '<span class="spacer"></span><span class="tag tag-blue">'+esc(t.skillPoints||'理论作业')+'</span>',
    S.user.role==='STUDENT'?'<button class="btn pri" onclick="LMS.submitForm('+S.taskId+')">提交作业</button>':'',
    '<button class="btn sm" onclick="LMS.exportTable(\'subTbl\',\'作业提交明细\')">导出 CSV</button>'])+
   head('成果提交与批阅','教师预览成果、按技能点打分并填评语；学生允许覆盖提交一次')+
   '<div class="grid g4">'+
     '<div class="stat"><div class="l">提交人数</div><div class="v">'+rows.length+'</div></div>'+
     '<div class="stat"><div class="l">已批阅</div><div class="v">'+rows.filter(r=>r.reviewStatus==='REVIEWED').length+'</div></div>'+
     '<div class="stat"><div class="l">逾期提交</div><div class="v">'+rows.filter(r=>r.isOverdue).length+'</div></div>'+
     '<div class="stat"><div class="l">覆盖提交</div><div class="v">'+rows.filter(r=>r.submitCount>=2).length+'</div></div></div>'+
   P('',T({id:'subTbl',rows:withScore,size:10,cols:[
     {title:'姓名',key:'studentName',render:r=>esc(r.studentName||U.userName(r.studentId))},
     {title:'成果文件',key:'originalName'},{title:'提交次数',key:'submitCount'},
     {title:'状态',key:'reviewStatus',render:r=>L.tag(r.reviewStatus==='REVIEWED'?'已批阅':'已提交',r.reviewStatus==='REVIEWED'?'tag-green':'tag-blue')},
     {title:'是否逾期',key:'isOverdue',render:r=>r.isOverdue?L.tag('逾期','tag-red'):L.tag('按时','')},
     {title:'得分',key:'score'},
     {title:'操作',key:'id',render:r=>(S.user.role==='TEACHER'?'<button class="link-btn" onclick="LMS.scoreForm('+r.id+')">评分</button> ':'')+
       '<button class="link-btn" onclick="LMS.submitDetail('+r.id+')">详情</button>'}]}),'','np'));
};
L.submitForm=tid=>{
  L.showModal('提交作业（允许覆盖一次）','<div class="field"><label>文字说明</label><input id="sb-c" value="已完成成果文件与工艺说明"></div>'+
    '<div class="field"><label>附件文件名（实操必填）</label><input id="sb-f" value="my_work_'+tid+'.zip"></div>'+
    '<div class="file-pick"><label class="file-btn" for="sb-real">选择文件</label><input class="file-input" id="sb-real" type="file" onchange="document.getElementById(\'sb-f\').value=this.files[0]?this.files[0].name:\'\'"><span class="file-name">图纸 / 视频 / 工程文件，≤50MB</span></div>',
    '<button class="btn" onclick="LMS.closeModal()">取消</button><button class="btn pri" onclick="LMS.doSubmit('+tid+')">提交</button>');
};
L.doSubmit=async tid=>{try{await A('POST','/tasks/'+tid+'/submit',{content:document.getElementById('sb-c').value,originalName:document.getElementById('sb-f').value});
  L.closeModal();L.toast('提交成功，学情统计已自动更新','ok');L.render();}catch(e){L.toast(e.message,'err');}};
L.submitDetail=id=>{var s=L.data.taskSubmits.find(x=>x.id===id);if(!s)return;
  var sc=L.data.taskScores.find(x=>x.submitId===id),t=L.data.practiceTasks.find(x=>x.id===s.taskId)||{};
  L.showModal('提交详情',
    '<div class="grid g2"><div class="field"><label>学生</label><input value="'+esc(U.userName(s.studentId))+'" readonly></div>'+
    '<div class="field"><label>作业</label><input value="'+esc(t.title||'')+'" readonly></div>'+
    '<div class="field"><label>成果文件</label><input value="'+esc(s.originalName||'-')+'" readonly></div>'+
    '<div class="field"><label>文件大小</label><input value="'+esc(fmtBytes(s.fileSize))+'" readonly></div>'+
    '<div class="field"><label>提交次数 / 状态</label><input value="'+s.submitCount+' 次 · '+(s.reviewStatus==='REVIEWED'?'已批阅':'已提交')+'" readonly></div>'+
    '<div class="field"><label>提交时间</label><input value="'+esc(fmtDate(s.submittedAt))+'" readonly></div></div>'+
    '<div class="field"><label>文字说明</label><textarea rows="2" readonly>'+esc(s.content||'')+'</textarea></div>'+
    (sc?'<div class="field"><label>技能点得分明细</label><input value="'+esc(typeof sc.skillScoreJson==='string'?sc.skillScoreJson:JSON.stringify(sc.skillScoreJson||{}))+'" readonly></div>'+
      '<div class="field"><label>总分 / 评语</label><input value="'+esc(sc.totalScore)+' · '+esc(sc.comment||'')+'" readonly></div>':''));
};
L.scoreForm=sid=>{
  var sub=L.data.taskSubmits.find(x=>x.id===sid),t=L.data.practiceTasks.find(x=>x.id===(sub&&sub.taskId))||{},
      old=L.data.taskScores.find(x=>x.submitId===sid);
  var pts=(t.skillPoints||'').split(',').filter(Boolean);
  L.showModal('按技能点评分 · '+esc(U.userName(sub?sub.studentId:0)),
    '<div class="grid g2"><div class="field"><label>总分（满分 100）</label><input id="sc-v" type="number" value="'+(old?old.totalScore:86)+'"></div>'+
    '<div class="field"><label>批阅状态</label><input value="'+(old?'修改评分':'首次评分，写入 SCORE 学习记录')+'" readonly></div></div>'+
    (pts.length?'<div class="sec-t" style="font-size:14px"><i></i>技能点明细</div><div class="grid g3">'+pts.map((p,i)=>'<div class="field"><label>'+esc(p)+'</label><input class="sk-pt" data-k="'+esc(p)+'" type="number" value="'+Math.round((+(document.getElementById('sc-v')?0:0))||28)+'"></div>').join('')+'</div>':'')+
    '<div class="field"><label>教师评语</label><input id="sc-c" value="'+esc(old?old.comment||'':'工艺路线清晰，操作规范。')+'"></div>',
    '<button class="btn" onclick="LMS.closeModal()">取消</button><button class="btn pri" onclick="LMS.doScore('+sid+')">保存评分</button>');
};
L.doScore=async sid=>{
  var obj={};document.querySelectorAll('.sk-pt').forEach(i=>obj[i.dataset.k]=+i.value||0);
  try{await A('POST','/tasks/submits/'+sid+'/score',{totalScore:+document.getElementById('sc-v').value,
    comment:document.getElementById('sc-c').value,skillScoreJson:JSON.stringify(obj)});
    L.closeModal();L.toast('评分完成，学情统计已自动更新','ok');L.render();}catch(e){L.toast(e.message,'err');}
};

/* ============ 成绩册 ============ */
L.views.gradebook=async function(){
  initCourse();var S=L.state;if(!S.courseId){put('<div class="empty">当前角色无可见课程</div>');return;}
  var ts=await A('GET','/tasks?courseId='+S.courseId);
  var all=[];for(var i=0;i<ts.length;i++){var rs=await A('GET','/tasks/'+ts[i].id+'/submits').catch(()=>[]);
    rs.forEach(s=>all.push({id:s.id,realName:U.userName(s.studentId),userNo:U.userNo(s.studentId),
      taskTitle:ts[i].title,taskCode:ts[i].taskCode,score:s.score==null?null:s.score,
      status:s.reviewStatus,overdue:s.isOverdue,submittedAt:fmtDate(s.submittedAt)}));}
  var scored=all.filter(r=>r.score!=null).map(r=>r.score);
  var bins=[0,0,0,0,0];scored.forEach(v=>{var i=v>=90?0:v>=80?1:v>=70?2:v>=60?3:4;bins[i]++;});
  var avg=scored.length?+(scored.reduce((a,b)=>a+b,0)/scored.length).toFixed(2):null;
  put(L.toolbar([cSelect(),'<span class="spacer"></span>',
    '<button class="btn sm" onclick="LMS.exportTable(\'gbTbl\',\'成绩册\')">导出成绩 CSV</button>'])+
   head('成绩概览','按课程归集，分数分布与明细两层视图')+
   '<div class="kpis">'+K('批阅记录',all.filter(r=>r.score!=null).length,'#165dff')+K('平均得分',avg==null?'-':avg,'#00b42a')+
     K('最高分',scored.length?Math.max.apply(null,scored):'-','#ff7d00')+K('最低分',scored.length?Math.min.apply(null,scored):'-','#f53f3f')+
     K('待批阅',all.filter(r=>r.status!=='REVIEWED').length,'#722ed1')+'</div>'+
   '<div class="grid g2">'+P('分数分布','<div class="chart" id="gbDist"></div>')+
     P('任务平均分','<div class="chart" id="gbTask"></div>')+'</div>'+
   head('成绩明细','支持排序、分页、搜索与 CSV 导出')+
   P('',T({id:'gbTbl',rows:all,size:12,cols:[
     {title:'姓名',key:'realName'},{title:'学号',key:'userNo'},{title:'作业',key:'taskTitle'},
     {title:'得分',key:'score',render:r=>r.score==null?L.tag('未批阅',''):'<b>'+r.score+'</b>'},
     {title:'状态',key:'status',render:r=>L.tag(r.status==='REVIEWED'?'已批阅':'已提交',r.status==='REVIEWED'?'tag-green':'tag-blue')},
     {title:'是否逾期',key:'overdue',render:r=>r.overdue?L.tag('逾期','tag-red'):L.tag('按时','')},
     {title:'提交时间',key:'submittedAt',cls:'tm'}]}),'','np'));
  CH(document.getElementById('gbDist'),{color:PAL,tooltip:{trigger:'axis'},grid:{left:44,right:22,top:24,bottom:30},
    xAxis:Object.assign(axes(),{type:'category',data:['90-100','80-89','70-79','60-69','<60']}),yAxis:Object.assign(axes(),{type:'value'}),
    series:[{type:'bar',data:bins,barMaxWidth:36,itemStyle:{color:p=>PAL[p.dataIndex],borderRadius:[4,4,0,0]},label:{show:true,position:'top'}}]});
  var taskAvg=ts.map(t=>{var a=all.filter(r=>r.taskCode===t.taskCode&&r.score!=null).map(r=>r.score);
    return {name:t.title.slice(0,8),v:a.length?+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1):0};});
  CH(document.getElementById('gbTask'),{color:PAL,tooltip:{trigger:'axis'},grid:{left:100,right:32,top:18,bottom:24},
    xAxis:Object.assign(axes(),{type:'value',max:100}),yAxis:Object.assign(axes(),{type:'category',data:taskAvg.map(t=>t.name),axisLabel:{fontSize:11,color:'#4e5969'}}),
    series:[{type:'bar',data:taskAvg.map(t=>t.v),barMaxWidth:16,itemStyle:{color:'#165dff',borderRadius:[0,4,4,0]},label:{show:true,position:'right',fontSize:11}}]});
};
})(window.LMS);
