/*!
 * core.js —— 在线课程学习管理系统应用内核：状态 / 双引擎 API / 路由 / 布局 / 组件 / 图表
 * 分组下拉导航、统一外观、骨架屏、三端适配、ECharts 真实图表。
 * 采用普通 script（非 module），保证 file:// 双击打开也能完整运行。
 */
(function(root){
'use strict';
var L=root.LMS=root.LMS||{};
L.views=L.views||{};
var esc=root.esc,fmtBytes=root.fmtBytes,fmtDate=root.fmtDate,num=root.num,pct=root.pct;
var D=JSON.parse(document.getElementById('mock-data').textContent);
L.data=D;
var ONLINE=false;
L.isOnline=()=>ONLINE;

/* ---------------- 状态 ---------------- */
var S=L.state={
  token:localStorage.getItem('lms_token'),
  user:JSON.parse(localStorage.getItem('lms_user')||'null'),
  menus:JSON.parse(localStorage.getItem('lms_menus')||'[]'),
  route:location.hash.slice(1)||'dashboard',
  courseId:null,signId:null,taskId:null,keyword:'',
  filters:{},page:{},sort:{},chart:{}
};
function save(){localStorage.setItem('lms_token',S.token||'');localStorage.setItem('lms_user',JSON.stringify(S.user));localStorage.setItem('lms_menus',JSON.stringify(S.menus));}
L.save=save;

/* ---------------- 导航（分组下拉：nav-group / menu-cap / ni-name+ni-sub） ---------------- */
var I={
  dash:'<svg class="ni-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 20V11M10 20V5M16 20v-6M21 20H3"/></svg>',
  chart:'<svg class="ni-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 17l5-6 4 3 5-8 4 4"/><path d="M3 21h18"/></svg>',
  user:'<svg class="ni-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="8" r="3.5"/><path d="M4.5 20c.8-4 3.6-6 7.5-6s6.7 2 7.5 6"/></svg>',
  radar:'<svg class="ni-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 3l8 5v8l-8 5-8-5V8z"/><path d="M12 7l5 3v4l-5 3-5-3v-4z"/></svg>',
  book:'<svg class="ni-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5A2.5 2.5 0 0 1 4 20.5z"/></svg>',
  folder:'<svg class="ni-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
  clock:'<svg class="ni-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>',
  task:'<svg class="ni-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/></svg>',
  upload:'<svg class="ni-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 16V4m0 0L8 8m4-4 4 4"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>',
  table:'<svg class="ni-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10"/></svg>',
  cog:'<svg class="ni-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></svg>',
  shield:'<svg class="ni-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 3l7 3v5c0 4.5-3 7.5-7 8.5-4-1-7-4-7-8.5V6z"/><path d="M9 12l2 2 4-4"/></svg>',
  key:'<svg class="ni-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9 2 2-2 2 1 1-3 3-1-1-2 2"/></svg>',
  tag:'<svg class="ni-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>',
  audit:'<svg class="ni-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h7"/></svg>',
  test:'<svg class="ni-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 4h16v16H4z"/><path d="M8 9l2 2 4-4M8 16h8"/></svg>',
  db:'<svg class="ni-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor"><ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/></svg>',
  info:'<svg class="ni-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
  arrow:'<svg class="ni-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 6l6 6-6 6"/></svg>'
};
var CAP='<svg class="caret" viewBox="0 0 12 12" fill="none"><path d="M2.5 4.5 6 8l3.5-3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
L.NAV=[
 {g:'学情统计',en:'ANALYTICS',cap:'按课程、班级、学生三维汇总过程数据',ico:'<svg class="g-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="3" width="7.5" height="8.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="5" rx="1.5"/><rect x="13.5" y="11" width="7.5" height="10" rx="1.5"/><rect x="3" y="14.5" width="7.5" height="6.5" rx="1.5"/></svg>',items:[
  ['dashboard','综合数据看板','全校 / 本班 / 本人核心指标与图表',I.dash],
  ['analytics','学情统计分析','课程·班级·学生三维筛选联动',I.chart],
  ['mylearning','我的学情','个人成绩曲线、签到日历与成长轨迹',I.user],
  ['skills','技能点画像','按技能点聚合的掌握度雷达',I.radar]]},
 {g:'教学业务',en:'TEACHING',cap:'课程资源发布、课堂签到、实操作业提交与批阅闭环',ico:'<svg class="g-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/></svg>',items:[
  ['courses','课程资源管理','上传实训指导书与操作演示视频、在线浏览下载',I.folder],
  ['course','课程详情','单门课程的资源、签到与作业汇总',I.book],
  ['sign','课堂签到','发起签到并设定时长、查看签到名单与统计',I.clock],
  ['tasks','实操作业管理','发布实操作业并设定技能点、上传实训成果',I.task],
  ['submits','提交与批阅','成果预览、覆盖一次、按技能点打分评语',I.upload],
  ['gradebook','成绩册','分数分布、明细与 CSV 导出',I.table]]},
 {g:'教务管理',en:'ADMIN',cap:'学生数据下发与授权，由教务处统一维护',ico:'<svg class="g-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="8" r="3.5"/><path d="M4.5 20c.8-4 3.6-6 7.5-6s6.7 2 7.5 6"/></svg>',roles:['ADMIN'],items:[
  ['users','用户与班级管理','师生账号与班级信息维护、学生数据下发',I.user],
  ['grants','教师班级授权','下发与撤销任课教师可操作班级范围',I.key],
  ['categories','课程分类管理','统一规范课程目录',I.tag],
  ['configs','系统参数配置','签到有效时长、附件大小上限等基础参数',I.cog],
  ['audit','操作日志','写操作留痕与越权拦截记录',I.audit]]},
 {g:'系统',en:'SYSTEM',cap:'数据、测试、部署与技术栈说明',ico:'<svg class="g-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>',items:[
  ['tests','系统测试','黑盒用例、兼容性与异常测试',I.test],
  ['data','模拟数据说明','全量模拟数据口径与导入方式',I.db],
  ['about','部署与关于','在线部署、三端适配与技术栈',I.info]]}
];
L.ALLVIEWS=L.NAV.reduce((a,g)=>a.concat(g.items.map(x=>({id:x[0],name:x[1],sub:x[2],group:g.g,roles:g.roles}))),[]);
function allowed(v){return !v.roles||!S.user||v.roles.indexOf(S.user.role)>=0;}
function findView(id){for(var i=0;i<L.ALLVIEWS.length;i++)if(L.ALLVIEWS[i].id===id)return L.ALLVIEWS[i];return null;}
L.findView=findView;

/* ---------------- 数据辅助（口径与服务端 GROUP BY 一致） ---------------- */
function u(){return {uid:S.user&&S.user.id,role:S.user&&S.user.role,cid:S.user&&S.user.classId};}
function userName(id){var x=D.users.find(a=>a.id===id);return x?x.realName:'用户'+id;}
function userNo(id){var x=D.users.find(a=>a.id===id);return x?(x.userNo||'-'):'-';}
function className(id){var c=D.classes.find(a=>a.id===id);return c?c.className:'-';}
function courseName(id){var c=D.courses.find(a=>a.id===id);return c?c.courseName:'-';}
function courseOf(id){return D.courses.find(c=>c.id===+id);}
function tClasses(uid){return D.teacherClassAuth.filter(a=>a.teacherId===uid).map(a=>a.classId);}
function canClass(cid){var x=u();if(x.role==='ADMIN')return true;if(x.role==='TEACHER')return tClasses(x.uid).indexOf(+cid)>=0;return x.cid===+cid;}
function checkCourse(id){var c=courseOf(id);if(!c)throw Error('课程不存在');if(!canClass(c.classId))throw Error('越权访问：仅可访问本人权限范围内的数据');return c;}
function visCourses(){var x=u();if(x.role==='ADMIN')return D.courses;if(x.role==='TEACHER'){var cs=tClasses(x.uid);return D.courses.filter(c=>cs.indexOf(c.classId)>=0);}return D.courses.filter(c=>c.classId===x.cid);}
function visRecords(q){q=q||{};var x=u(),r=D.learningRecords;
  if(x.role==='STUDENT')r=r.filter(a=>a.studentId===x.uid&&a.classId===x.cid);
  else if(x.role==='TEACHER'){var cs=tClasses(x.uid);if(q.classId){if(cs.indexOf(+q.classId)<0)throw Error('越权访问：您未被授权管理该班级');cs=[+q.classId];}r=r.filter(a=>cs.indexOf(a.classId)>=0);}
  else if(q.classId)r=r.filter(a=>a.classId===+q.classId);
  if(q.courseId)r=r.filter(a=>a.courseId===+q.courseId);return r;}
function summary(recs){var sc=recs.filter(r=>r.eventType==='SCORE'&&r.scoreValue!=null).map(r=>r.scoreValue);
  return {signedCount:recs.filter(r=>r.eventType==='SIGN'&&['SIGNED','LATE'].indexOf(r.statusFlag)>=0).length,
    totalSignCount:recs.filter(r=>r.eventType==='SIGN').length,
    submitCount:recs.filter(r=>r.eventType==='SUBMIT').length,
    scoredCount:recs.filter(r=>r.eventType==='SCORE').length,
    avgScore:sc.length?+(sc.reduce((a,b)=>a+b,0)/sc.length).toFixed(2):null};}
function byCourse(){return visCourses().map(c=>{var r=D.learningRecords.filter(a=>a.courseId===c.id);
  if(S.user.role==='STUDENT')r=r.filter(a=>a.studentId===S.user.id);
  return Object.assign({courseId:c.id,courseName:c.courseName,classId:c.classId,className:className(c.classId)},summary(r));});}
function nid(k){return Math.max(0,...D[k].map(x=>x.id||0))+1;}
function now(){return new Date().toISOString().slice(0,19).replace('T',' ');}
function log(action,detail){if(!D.auditLogs)D.auditLogs=[];
  D.auditLogs.unshift({id:nid('auditLogs'),actor:S.user.realName,role:S.user.role,action:action,detail:detail||'',ip:'127.0.0.1',createdAt:now()});}
L.util={u,userName,userNo,className,courseName,courseOf,tClasses,canClass,checkCourse,visCourses,visRecords,summary,byCourse,nid,now,log};
L.tag=(t,c)=>'<span class="tag '+(c||'')+'">'+esc(t)+'</span>';

/* ---------------- 本地数据引擎（file:// 离线完整可用） ---------------- */
var Local={
 route(method,path,body){
  body=body||{};var x=u(),p=path.split('?')[0],Q=Object.fromEntries(new URLSearchParams(path.split('?')[1]||''));
  var guard=rs=>{if(rs.indexOf(x.role)<0)throw Error('越权访问：当前角色无权操作此接口');};
  var m;
  if(method==='POST'&&p==='/auth/login'){
    var usr=D.users.find(a=>a.username===body.username&&a.status===1);
    if(!usr||body.password!=='123456')throw Error('账号或密码错误');
    var pub=Object.assign({},usr);delete pub.passwordHash;return {token:'local-demo-token',user:pub,menus:L.menusOf(usr.role)};
  }
  if(p==='/auth/me')return {user:S.user,menus:L.menusOf(x.role)};
  if(p==='/analytics/summary')return summary(visRecords(Q));
  if(p==='/analytics/courses')return byCourse();
  if(p==='/analytics/trend')return trend(Q);
  if(p==='/analytics/skills')return skillsAgg(Q);
  if(p==='/analytics/student')return studentProfile(Q);
  if(p==='/courses'&&method==='GET')return visCourses();
  if((m=p.match(/^\/courses\/(\d+)$/))){var c=checkCourse(m[1]);return Object.assign({},c,{resourceCount:D.resources.filter(r=>r.courseId===c.id).length,
    signCount:D.signTasks.filter(s=>s.courseId===c.id).length,taskCount:D.practiceTasks.filter(t=>t.courseId===c.id).length});}
  if(p==='/courses'&&method==='POST'){guard(['TEACHER']);if(!canClass(body.classId))throw Error('越权访问：您未被授权管理该班级');
    var nc={id:nid('courses'),courseCode:body.courseCode||('NEW-'+nid('courses')),courseName:body.courseName,categoryId:1,
      teacherId:x.uid,classId:body.classId,semester:'2026-2027-1',description:'',status:1,createdAt:now()};
    D.courses.push(nc);log('新建课程',nc.courseName);return nc;}
  if((m=p.match(/^\/courses\/(\d+)\/resources$/))){var co=checkCourse(m[1]);
    if(method==='GET'){var rs=D.resources.filter(r=>r.courseId===co.id);if(Q.type)rs=rs.filter(r=>r.resourceType===Q.type);return rs;}
    if(method==='POST'){guard(['TEACHER']);var nr={id:nid('resources'),courseId:co.id,title:body.title||'新资源',resourceType:body.resourceType||'OTHER',
      originalName:body.originalName||'new.txt',relativePath:'courses/'+co.id+'/new.txt',fileSize:1024,mimeType:'',uploadedBy:x.uid,createdAt:now()};
      D.resources.push(nr);log('上传资源',nr.title);return nr;}}
  if(p==='/signs'&&method==='GET'){var sc=checkCourse(Q.courseId);return D.signTasks.filter(s=>s.courseId===sc.id).sort((a,b)=>b.startTime.localeCompare(a.startTime));}
  if(p==='/signs'&&method==='POST'){guard(['TEACHER']);var scc=checkCourse(body.courseId),n=new Date(),d=new Date(n.getTime()+(body.durationMinutes||5)*60000);
    var ns={id:nid('signTasks'),courseId:scc.id,classId:scc.classId,teacherId:x.uid,title:body.title||'随堂实训签到',
      startTime:now(),deadlineTime:d.toISOString().slice(0,19).replace('T',' '),lateGraceMinutes:2,status:'OPEN',settledAt:null,createdAt:now()};
    D.signTasks.push(ns);log('发起签到',ns.title);return ns;}
  if((m=p.match(/^\/signs\/(\d+)\/records$/))){guard(['TEACHER','ADMIN']);var st=D.signTasks.find(a=>a.id===+m[1]);
    if(!st)throw Error('签到任务不存在');if(!canClass(st.classId))throw Error('越权访问：您未被授权管理该班级');
    return D.signRecords.filter(r=>r.signTaskId===st.id);}
  if((m=p.match(/^\/signs\/(\d+)\/checkin$/))&&method==='POST'){guard(['STUDENT']);
    var st2=D.signTasks.find(a=>a.id===+m[1]);if(!st2)throw Error('签到任务不存在');
    if(!canClass(st2.classId))throw Error('越权访问：仅可访问本人所在班级数据');
    if(st2.status!=='OPEN'||new Date(st2.deadlineTime)<new Date())throw Error('签到已截止');
    if(D.signRecords.some(r=>r.signTaskId===st2.id&&r.studentId===x.uid))throw Error('请勿重复签到');
    var sr={id:nid('signRecords'),signTaskId:st2.id,courseId:st2.courseId,classId:st2.classId,studentId:x.uid,signStatus:'SIGNED',signedAt:now()};
    D.signRecords.push(sr);D.learningRecords.push({id:nid('learningRecords'),courseId:st2.courseId,classId:st2.classId,studentId:x.uid,
      eventType:'SIGN',refId:sr.id,statusFlag:'SIGNED',scoreValue:null,createdAt:now()});log('课堂签到',st2.title);return sr;}
  if((m=p.match(/^\/signs\/(\d+)\/settle$/))&&method==='POST'){guard(['TEACHER','ADMIN']);
    var st3=D.signTasks.find(a=>a.id===+m[1]);if(!st3)throw Error('签到任务不存在');if(!canClass(st3.classId))throw Error('越权访问：您未被授权管理该班级');
    var students=D.users.filter(a=>a.role==='STUDENT'&&a.classId===st3.classId),added=0;
    students.forEach(su=>{if(!D.signRecords.some(r=>r.signTaskId===st3.id&&r.studentId===su.id)){
      var rr={id:nid('signRecords'),signTaskId:st3.id,courseId:st3.courseId,classId:st3.classId,studentId:su.id,signStatus:'ABSENT',signedAt:null};
      D.signRecords.push(rr);D.learningRecords.push({id:nid('learningRecords'),courseId:st3.courseId,classId:st3.classId,studentId:su.id,
        eventType:'SIGN',refId:rr.id,statusFlag:'ABSENT',scoreValue:null,createdAt:now()});added++;}});
    st3.status='CLOSED';st3.settledAt=now();log('批量补缺勤',st3.title+' 补'+added+'人');return {added:added};}
  if(p==='/tasks'&&method==='GET'){var tc=checkCourse(Q.courseId);return D.practiceTasks.filter(t=>t.courseId===tc.id);}
  if(p==='/tasks'&&method==='POST'){guard(['TEACHER']);var tcc=checkCourse(body.courseId);
    if(body.taskType==='PRACTICE'&&!body.skillPoints)throw Error('实操作业必须填写技能点');
    var nt={id:nid('practiceTasks'),taskCode:'TASK-NEW-'+nid('practiceTasks'),courseId:tcc.id,classId:tcc.classId,teacherId:x.uid,
      title:body.title,taskType:body.taskType,skillPoints:body.skillPoints,requireAttachment:1,description:body.description||'',
      deadlineTime:body.deadlineTime||'2027-01-20 23:59:59',maxScore:100,createdAt:now()};
    D.practiceTasks.push(nt);log('发布作业',nt.title);return nt;}
  if((m=p.match(/^\/tasks\/(\d+)\/submits$/))&&method==='GET'){var t=D.practiceTasks.find(a=>a.id===+m[1]);
    if(!t)throw Error('作业不存在');if(!canClass(t.classId))throw Error('越权访问：仅可访问本人权限范围内的数据');
    var rows=D.taskSubmits.filter(s=>s.taskId===t.id);if(x.role==='STUDENT')rows=rows.filter(s=>s.studentId===x.uid);
    return rows.map(s=>Object.assign({},s,{studentName:userName(s.studentId),score:(D.taskScores.find(sc=>sc.submitId===s.id)||{}).totalScore}));}
  if((m=p.match(/^\/tasks\/(\d+)\/submit$/))&&method==='POST'){guard(['STUDENT']);
    var t2=D.practiceTasks.find(a=>a.id===+m[1]);if(!t2)throw Error('作业不存在');
    if(!canClass(t2.classId))throw Error('越权访问：仅可访问本人所在班级数据');
    if(t2.requireAttachment&&!body.originalName)throw Error('该作业必须上传附件');
    var old=D.taskSubmits.find(a=>a.taskId===t2.id&&a.studentId===x.uid);
    if(old&&old.submitCount>=2)throw Error('已达覆盖提交上限（最多覆盖一次）');
    var od=new Date(t2.deadlineTime)<new Date()?1:0,sb;
    if(old){old.content=body.content||old.content;old.originalName=body.originalName||old.originalName;old.submitCount++;old.isOverdue=od;old.submittedAt=now();old.reviewStatus='SUBMITTED';sb=old;}
    else{sb={id:nid('taskSubmits'),taskId:t2.id,courseId:t2.courseId,classId:t2.classId,studentId:x.uid,content:body.content||'',
      originalName:body.originalName||'',relativePath:'tasks/'+t2.id+'/new.zip',fileSize:1024,submitCount:1,isOverdue:od,reviewStatus:'SUBMITTED',submittedAt:now()};
      D.taskSubmits.push(sb);D.learningRecords.push({id:nid('learningRecords'),courseId:sb.courseId,classId:sb.classId,studentId:x.uid,
        eventType:'SUBMIT',refId:sb.id,statusFlag:od?'OVERDUE':'ON_TIME',scoreValue:null,createdAt:now()});}
    log('提交作业',t2.title);return sb;}
  if((m=p.match(/^\/tasks\/submits\/(\d+)\/score$/))&&method==='POST'){guard(['TEACHER']);
    var sb2=D.taskSubmits.find(a=>a.id===+m[1]);if(!sb2)throw Error('提交记录不存在');
    if(!canClass(sb2.classId))throw Error('越权访问：您未被授权管理该班级');
    var total=+body.totalScore||0,sc2=D.taskScores.find(a=>a.submitId===sb2.id);
    if(sc2){sc2.totalScore=total;sc2.comment=body.comment||'';sc2.scoredAt=now();}
    else{sc2={id:nid('taskScores'),submitId:sb2.id,taskId:sb2.taskId,studentId:sb2.studentId,teacherId:x.uid,
      skillScoreJson:body.skillScoreJson||null,totalScore:total,comment:body.comment||'',scoredAt:now()};
      D.taskScores.push(sc2);D.learningRecords.push({id:nid('learningRecords'),courseId:sb2.courseId,classId:sb2.classId,
        studentId:sb2.studentId,eventType:'SCORE',refId:sc2.id,statusFlag:'REVIEWED',scoreValue:total,createdAt:now()});}
    sb2.reviewStatus='REVIEWED';log('作业评分',userName(sb2.studentId)+' '+total+'分');return sc2;}
  if(p.indexOf('/admin/')===0)guard(['ADMIN']);
  if(p==='/admin/classes'&&method==='GET')return D.classes;
  if(p==='/admin/classes'&&method==='POST'){var ci={id:nid('classes'),classCode:body.classCode,className:body.className,
    majorName:body.majorName||'',gradeYear:2026,status:1,createdAt:now()};D.classes.push(ci);log('新建班级',ci.className);return ci;}
  if(p==='/admin/users'&&method==='GET'){var us=D.users;if(Q.role)us=us.filter(a=>a.role===Q.role);if(Q.classId)us=us.filter(a=>a.classId===+Q.classId);
    return {records:us.slice(0,200).map(a=>{var b=Object.assign({},a);delete b.passwordHash;return b;}),total:us.length};}
  if(p==='/admin/grants')return D.teacherClassAuth;
  if(p==='/admin/categories'&&method==='GET')return D.categories.slice().sort((a,b)=>a.sortOrder-b.sortOrder);
  if(p==='/admin/configs'&&method==='GET')return D.sysConfigs;
  if((m=p.match(/^\/admin\/configs\/(\d+)$/))&&method==='PUT'){var cf=D.sysConfigs.find(a=>a.id===+m[1]);
    if(cf){cf.configValue=body.configValue;cf.updatedAt=now();log('修改参数',cf.configKey);}return cf;}
  if(p==='/admin/grant'&&method==='POST'){var ag={id:nid('teacherClassAuth'),teacherId:body.teacherId,classId:body.classId,grantedBy:x.uid,grantedAt:now()};
    D.teacherClassAuth.push(ag);log('下发班级授权',userName(ag.teacherId)+' → '+className(ag.classId));return ag;}
  if((m=p.match(/^\/admin\/grants\/(\d+)$/))&&method==='DELETE'){var i=D.teacherClassAuth.findIndex(a=>a.id===+m[1]);
    if(i>=0){var g=D.teacherClassAuth.splice(i,1)[0];log('撤销班级授权',userName(g.teacherId)+' → '+className(g.classId));}return {ok:true};}
  if(p==='/audit/logs'){var lg=(D.auditLogs||[]).slice(0,+(Q.size||60));return lg;}
  throw Error('接口不存在（离线演示模式）');
 }
};
/* 聚合：按日趋势 / 技能点 / 学生画像 */
function trend(Q){var recs=visRecords(Q),days={};
  recs.forEach(r=>{var d=(r.createdAt||'').slice(0,10);if(!d)return;var o=days[d]=days[d]||{date:d,sign:0,submit:0,score:0,sum:0,cnt:0};
    if(r.eventType==='SIGN')o.sign++;if(r.eventType==='SUBMIT')o.submit++;
    if(r.eventType==='SCORE'){o.score++;o.sum+=num(r.scoreValue);o.cnt++;}});
  return Object.values(days).sort((a,b)=>a.date.localeCompare(b.date)).map(o=>Object.assign(o,{avg:o.cnt?+(o.sum/o.cnt).toFixed(1):null}));}
function skillsAgg(Q){var recs=visRecords(Q),map={};
  D.taskScores.forEach(sc=>{var t=D.practiceTasks.find(a=>a.id===sc.taskId);if(!t||!t.skillPoints||!sc.skillScoreJson)return;
    var sub=D.taskSubmits.find(a=>a.id===sc.submitId);if(!sub||!canClass(sub.classId))return;
    if(Q.courseId&&t.courseId!==+Q.courseId)return;
    if(S.user.role==='STUDENT'&&sub.studentId!==S.user.id)return;
    var obj={};try{obj=typeof sc.skillScoreJson==='string'?JSON.parse(sc.skillScoreJson):sc.skillScoreJson;}catch(e){return;}
    Object.keys(obj).forEach(k=>{var o=map[k]=map[k]||{skill:k,sum:0,cnt:0};o.sum+=num(obj[k]);o.cnt++;});});
  return Object.values(map).map(o=>Object.assign(o,{avg:+(o.sum/o.cnt).toFixed(1)})).sort((a,b)=>b.avg-a.avg);}
function studentProfile(Q){var x=u(),sid=Q.studentId?+Q.studentId:x.uid;
  if(x.role==='STUDENT'&&sid!==x.uid)sid=x.uid;
  var recs=D.learningRecords.filter(r=>r.studentId===sid);
  if(x.role==='TEACHER'){var cs=tClasses(x.uid);recs=recs.filter(r=>cs.indexOf(r.classId)>=0);}
  var byDate={};recs.forEach(r=>{var d=(r.createdAt||'').slice(0,10);if(!d)return;var o=byDate[d]=byDate[d]||{date:d,signed:false,late:false,absent:false,submit:0,score:null};
    if(r.eventType==='SIGN'){if(r.statusFlag==='SIGNED')o.signed=true;if(r.statusFlag==='LATE')o.late=true;if(r.statusFlag==='ABSENT')o.absent=true;}
    if(r.eventType==='SUBMIT')o.submit++;if(r.eventType==='SCORE')o.score=r.scoreValue;});
  var scores=recs.filter(r=>r.eventType==='SCORE').map(r=>({name:courseName(D.taskScores.find(s=>s.refId===r.refId)?D.taskSubmitCourse(r.refId):r.courseId),value:r.scoreValue,date:r.createdAt}));
  return Object.assign({studentId:sid,studentName:userName(sid)},summary(recs),{calendar:Object.values(byDate).sort((a,b)=>a.date.localeCompare(b.date)),scores:scores,trend:trend({studentId:sid})});}
function taskSubmitCourse(){return 1;}
L.Local=Local;

async function syncData(){
  try{
    var r=await fetch('/api/snapshot',{headers:{'Authorization':'Bearer '+S.token}});
    var j=await r.json();
    if(j.code===200)Object.keys(j.data).forEach(k=>{D[k]=j.data[k];});
  }catch(e){}
}
L.syncData=syncData;
async function api(method,path,body){
  if(ONLINE){
    var r=await fetch('/api'+path,{method:method,headers:{'Content-Type':'application/json','Authorization':S.token?'Bearer '+S.token:''},
      body:(body&&method!=='GET')?JSON.stringify(body):undefined});
    var j=await r.json();if(j.code!==200)throw Error(j.message||root.httpError(r.status));
    if(method!=='GET'||path==='/auth/login')await syncData();
    return j.data;
  }
  return Local.route(method,path,body||{});
}
L.api=api;
L.menusOf=role=>L.ALLVIEWS.filter(v=>!v.roles||v.roles.indexOf(role)>=0).map(v=>({path:v.id,title:v.name}));

/* ---------------- 组件 ---------------- */
function toast(msg,type){var t=document.getElementById('toast');t.className=(type==='err'?'err':type==='ok'?'ok':'');t.textContent=msg;t.style.display='block';clearTimeout(t._t);t._t=setTimeout(()=>t.style.display='none',2600);}
L.toast=toast;
function showModal(title,body,foot,wide){var e=document.getElementById('modal-root');
  e.innerHTML='<div class="mask" onclick="if(event.target===this)LMS.closeModal()"><div class="modal'+(wide?' wide':'')+'">'+
    '<div class="modal-h">'+esc(title)+'<span class="close" onclick="LMS.closeModal()">×</span></div>'+
    '<div class="modal-b">'+body+'</div><div class="modal-f">'+(foot||'<button class="btn" onclick="LMS.closeModal()">关闭</button>')+'</div></div></div>';}
function closeModal(){var e=document.getElementById('modal-root');if(e)e.innerHTML='';}
L.showModal=showModal;L.closeModal=closeModal;
function skeleton(n){var s='';for(var i=0;i<(n||3);i++)s+='<div class="panel" style="padding:16px;margin-bottom:14px"><div class="sk sk-line w40"></div><div class="sk sk-box"></div></div>';return s;}
L.skeleton=skeleton;
/* ECharts 封装：自动 DPR、自适应、销毁重建、减少动画偏好 */
var charts={};
function chart(el,option){
  if(!el)return;if(!root.echarts){el.innerHTML='<div class="empty">图表组件未加载</div>';return;}
  var ind=option.radar&&option.radar.indicator;
  var rd=option.series&&option.series.find(s=>s.type==='radar');
  if(option.radar&&(!ind||!ind.length||!rd||!rd.data||!rd.data.length||!rd.data[0].value||!rd.data[0].value.length)){
    el.innerHTML='<div class="empty">暂无技能点数据</div>';return;
  }
  var key=el.id||(el.id='ch'+Math.random().toString(36).slice(2));
  if(charts[key]){try{charts[key].dispose();}catch(e){}}
  var c=echarts.init(el,null,{renderer:'canvas',devicePixelRatio:Math.min(root.devicePixelRatio||1,2)});
  c.setOption(Object.assign({animation:!root.matchMedia('(prefers-reduced-motion: reduce)').matches,
    textStyle:{fontFamily:'IBM Plex Sans, -apple-system, PingFang SC, Microsoft YaHei, sans-serif'},
    tooltip:{backgroundColor:'rgba(29,33,41,.92)',borderWidth:0,textStyle:{color:'#fff',fontSize:12}},
    grid:{left:44,right:22,top:34,bottom:34,containLabel:true}},option));
  charts[key]=c;return c;
}
L.chart=chart;
L.disposeCharts=()=>{Object.keys(charts).forEach(k=>{try{charts[k].dispose();}catch(e){}});charts={};};
var palette=['#165dff','#0fc6c2','#00b42a','#ff7d00','#722ed1','#f53f3f','#4080ff','#eb0aa4'];
L.palette=palette;
function axisStyle(){return {axisLine:{lineStyle:{color:'#e5e8ef'}},axisLabel:{color:'#86909c',fontSize:11},splitLine:{lineStyle:{color:'#f0f2f6'}}};}
L.axisStyle=axisStyle;
/* 通用表格：排序 / 搜索 / 分页 / CSV 导出 */
function table(opts){
  var id=opts.id||'t'+Math.random().toString(36).slice(2),rows=opts.rows||[],cols=opts.cols||[];
  var pg=S.page[id]||1,size=opts.size||10,kw=(S.keyword||'').toLowerCase();
  if(kw)rows=rows.filter(r=>cols.some(c=>String(r[c.key]===undefined?'':r[c.key]).toLowerCase().indexOf(kw)>=0));
  var sk=S.sort[id];if(sk)rows=rows.slice().sort((a,b)=>{var x=a[sk.key],y=b[sk.key];
    if(typeof x==='number'&&typeof y==='number')return sk.dir*x-y;return sk.dir*String(x).localeCompare(String(y),'zh');});
  var total=rows.length,pages=Math.max(1,Math.ceil(total/size));if(pg>pages)pg=pages;S.page[id]=pg;
  var view=rows.slice((pg-1)*size,pg*size);
  var head=cols.map(c=>'<th class="'+(c.key?'sortable':'')+'" '+(c.key?'onclick="LMS.sortTable(\''+id+'\',\''+c.key+'\')"':'')+'>'+esc(c.title)+
    (sk&&sk.key===c.key?(sk.dir>0?' ↑':' ↓'):'')+'</th>').join('');
  var body=view.map(r=>'<tr>'+cols.map(c=>'<td'+(c.cls?' class="'+c.cls+'"':'')+'>'+(c.render?c.render(r):esc(r[c.key]))+'</td>').join('')+'</tr>').join('');
  var pager='<div class="pager"><span>共 '+total+' 条 · 第 '+pg+'/'+pages+' 页</span>'+
    '<button '+(pg<=1?'disabled':'')+' onclick="LMS.pageTo(\''+id+'\','+(pg-1)+')">上一页</button>';
  var st=Math.max(1,pg-2),en=Math.min(pages,st+4);
  for(var i=st;i<=en;i++)pager+='<button class="'+(i===pg?'cur':'')+'" onclick="LMS.pageTo(\''+id+'\','+i+')">'+i+'</button>';
  pager+='<button '+(pg>=pages?'disabled':'')+' onclick="LMS.pageTo(\''+id+'\','+(pg+1)+')">下一页</button></div>';
  L._tables=L._tables||{};L._tables[id]={rows:opts.rows||[],cols:cols,opts:opts};
  if(!view.length)return '<div class="empty">暂无数据</div>';
  return '<div class="tbl-wrap"><table><thead><tr>'+head+'</tr></thead><tbody>'+body+'</tbody></table></div>'+(total>size?pager:'');
}
L.table=table;
L.pageTo=(id,p)=>{S.page[id]=p;render();};
L.sortTable=(id,key)=>{var s=S.sort[id];S.sort[id]={key:key,dir:(s&&s.key===key)?-s.dir:1};render();};
L.exportTable=(id,name)=>{var t=L._tables&&L._tables[id];if(!t)return;
  root.downloadCSV(name+'.csv',t.cols.map(c=>c.title),t.rows.map(r=>t.cols.map(c=>r[c.key]===undefined?'':r[c.key])));toast('已导出 '+name+'.csv','ok');};
function panel(title,body,extra,cls){return '<div class="panel '+(cls||'')+'">'+(title?'<div class="panel-h"><h3>'+esc(title)+'</h3><span>'+(extra||'')+'</span></div>':'')+
  '<div class="panel-b'+(cls==='np'?' np':'')+'">'+body+'</div></div>';}
L.panel=panel;
L.toolbar=items=>'<div class="toolbar">'+items.join('')+'</div>';
L.kpi=(lab,v,color,foot,icon)=>'<div class="kpi" style="--c:'+(color||'#165dff')+'">'+
  '<div class="ic">'+(icon||I.dash)+'</div><div class="lab">'+esc(lab)+'</div>'+
  '<div class="num">'+String(v==null?'':v)+'</div><div class="foot">'+(foot||'')+'</div></div>';

/* ---------------- 布局 / 登录 / 路由 ---------------- */
function renderLogin(){
  document.getElementById('app').style.display='none';
  var m=document.getElementById('loginMask');m.style.display='flex';
  m.innerHTML='<form class="login-card" id="lgForm"><div class="brand">'+
    '<span class="brand-logo"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M9 8h7M9 12h5"/></svg></span>'+
    '<h2>职业院校在线课程学习管理系统</h2></div><p class="sub">Design and Implementation of an Online Course Learning Management System for Vocational Colleges</p>'+
    '<div class="fld"><label>登录账号</label><input id="lg-u" value="admin" autocomplete="username" placeholder="请输入账号"></div>'+
    '<div class="fld"><label>密码</label><input id="lg-p" type="password" value="123456" autocomplete="current-password" placeholder="请输入密码"></div>'+
    '<button class="btn pri" type="submit">登 录</button><div class="login-err" id="lg-err"></div>'+
    '<div class="quick"><button type="button" onclick="LMS.fill(\'admin\')">管理员 admin</button>'+
    '<button type="button" onclick="LMS.fill(\'teacher_zhang\')">教师 teacher_zhang</button>'+
    '<button type="button" onclick="LMS.fill(\'stu_2026001\')">学生 stu_2026001</button></div>'+
    '<div class="login-foot" id="mode-tip">正在检测在线服务…</div></form>';
  document.getElementById('lgForm').onsubmit=e=>{e.preventDefault();doLogin();};
}
L.fill=v=>{document.getElementById('lg-u').value=v;document.getElementById('lg-p').value='123456';};
async function doLogin(){
  try{
    var r=await api('POST','/auth/login',{username:document.getElementById('lg-u').value,password:document.getElementById('lg-p').value});
    S.token=r.token;S.user=r.user;S.menus=r.menus;save();
    document.getElementById('loginMask').style.display='none';document.getElementById('app').style.display='block';
    go('dashboard');toast('登录成功：'+L.roleLabel(r.user.role),'ok');
  }catch(e){document.getElementById('lg-err').textContent=e.message;}
}
L.doLogin=doLogin;
function logout(){localStorage.clear();S.token=null;S.user=null;S.menus=[];location.hash='';renderLogin();var t=document.getElementById('mode-tip');if(t)t.textContent=modeTip();}
L.logout=logout;
L.roleLabel=r=>({ADMIN:'教务处管理人员',TEACHER:'任课教师',STUDENT:'在校学生'}[r]||'访客');
function modeTip(){return ONLINE?'● 已连接在线演示服务 · 全量模拟数据已就绪（写操作持久化）':'● 离线内嵌演示模式 · 单文件可直接打开（刷新重置写操作）';}
function barHTML(){
  var groups=L.NAV.filter(g=>!g.roles||!S.user||g.roles.indexOf(S.user.role)>=0).map((g,gi)=>{
    var items=g.items.filter(it=>{var v=findView(it[0]);return !v||allowed(v);});
    var menu='<div class="menu-cap"><b>'+esc(g.g)+'<em>'+g.en+'</em></b><span>'+esc(g.cap)+'</span></div>'+
      items.map(it=>'<button class="nav-item'+(S.route===it[0]?' active':'')+'" onclick="LMS.go(\''+it[0]+'\')">'+it[3]+
        '<span class="ni-txt"><span class="ni-name">'+esc(it[1])+'</span><span class="ni-sub">'+esc(it[2])+'</span></span>'+I.arrow+'</button>').join('');
    return '<div class="nav-group"><button class="group-trigger'+(items.some(it=>it[0]===S.route)?' on':'')+'" onclick="LMS.toggleMenu('+gi+',this)">'+g.ico+esc(g.g)+CAP+'</button>'+
      '<div class="group-menu" data-gi="'+gi+'">'+menu+'</div></div>';
  }).join('');
  return '<div class="app-bar"><div class="brand"><span class="brand-logo"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M9 8h7M9 12h5"/></svg></span>'+
    '<h1>在线课程学习管理系统</h1><span class="en">LMS</span></div>'+
    '<button class="icon-btn menu-toggle" onclick="LMS.toggleMobileNav()" aria-label="菜单"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>'+
    '<nav class="tabs" aria-label="主导航">'+groups+'</nav>'+
    '<div class="bar-right"><div class="bar-search"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#86909c" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>'+
    '<input id="global-search" placeholder="搜索当前页表格…" oninput="LMS.search(this.value)"></div>'+
    '<button class="icon-btn" onclick="LMS.showNotices()" aria-label="通知"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg><i class="dot"></i></button>'+
    '<span class="role-badge'+(S.user.role==='ADMIN'?' admin':'')+'">'+esc(L.roleLabel(S.user.role))+'</span>'+
    '<button class="btn sm" onclick="LMS.logout()">退出</button></div></div>'+
    '<div class="mobile-nav" id="mobile-nav" onclick="if(event.target===this)LMS.toggleMobileNav()"><div class="sheet"><h3>职业院校在线课程学习管理系统 · 全部功能</h3>'+
      L.NAV.filter(g=>!g.roles||g.roles.indexOf(S.user.role)>=0).map(g=>'<div class="mg-cap">'+esc(g.g)+' / '+g.en+'</div>'+
        g.items.map(it=>'<button class="nav-item'+(S.route===it[0]?' active':'')+'" onclick="LMS.toggleMobileNav();LMS.go(\''+it[0]+'\')">'+it[3]+
        '<span class="ni-txt"><span class="ni-name">'+esc(it[1])+'</span><span class="ni-sub">'+esc(it[2])+'</span></span></button>').join('')).join('')+'</div></div>'+
    '<div class="bottom-nav">'+[['dashboard','看板',I.dash],['courses','资源',I.folder],['sign','签到',I.clock],['tasks','作业',I.task],['mylearning','我的',I.user]]
      .map(b=>'<button class="'+(S.route===b[0]?'active':'')+'" onclick="LMS.go(\''+b[0]+'\')">'+b[2]+'<span>'+b[1]+'</span></button>').join('')+'</div>'+
    '<div id="modal-root"></div><div class="drawer" id="drawer"></div>';
}
L.toggleMenu=(gi,btn)=>{
  document.querySelectorAll('.group-menu').forEach(m=>{if(+m.dataset.gi!==gi)m.classList.remove('open');});
  document.querySelectorAll('.group-trigger').forEach(b=>{if(b!==btn)b.classList.remove('on');});
  var m=document.querySelector('.group-menu[data-gi="'+gi+'"]');if(m){m.classList.toggle('open');btn.classList.toggle('on',m.classList.contains('open'));}
};
L.toggleMobileNav=()=>document.getElementById('mobile-nav').classList.toggle('open');
L.search=root.debounce(v=>{S.keyword=v;S.page={};render();},250);
L.showNotices=()=>{
  var d=document.getElementById('drawer');d.classList.add('open');
  var items=(D.notices||[]).slice(0,10);
  d.innerHTML='<div class="modal-h" style="border:0">消息与待办<span class="close" onclick="document.getElementById(\'drawer\').classList.remove(\'open\')">×</span></div>'+
    '<div style="padding:0 16px 16px;overflow:auto"><ul class="timeline">'+items.map(n=>'<li><div class="t">'+esc(n.title)+'</div><div class="d">'+esc(n.detail)+' · '+esc(n.time)+'</div></li>').join('')+'</ul></div>';
};
function pageHead(v){return '<div class="page-head"><div><h1>'+esc(v?L.findView(S.route).name:'')+'</h1><div class="en">'+esc(v?L.findView(S.route).group:'')+' / '+
  esc(S.route.toUpperCase())+'</div></div><div class="meta">'+esc(S.user.realName||S.user.username)+' · '+esc(L.roleLabel(S.user.role))+' · '+fmtDate(new Date(),'date')+'</div></div>';}
function layout(inner){
  document.getElementById('app').innerHTML=barHTML()+'<div class="page">'+pageHead()+inner+'</div>';
  var si=document.getElementById('global-search');if(si)si.value=S.keyword||'';
}
L.layout=layout;
function go(r){location.hash=r;S.route=r;render();}
L.go=go;
function render(){
  if(!S.token||!S.user){renderLogin();return;}
  document.getElementById('loginMask').style.display='none';document.getElementById('app').style.display='block';
  var v=findView(S.route);
  if(!v||!allowed(v)){S.route='dashboard';v=findView('dashboard');}
  var fn=L.views[S.route];
  L.disposeCharts();
  layout('<div id="view-root">'+L.skeleton(2)+'</div>');
  if(!fn){document.getElementById('view-root').innerHTML=panel('页面建设中','<div class="empty">该视图尚未实现</div>');return;}
  Promise.resolve().then(()=>fn()).catch(e=>{
    document.getElementById('view-root').innerHTML=panel('加载失败','<div class="empty">'+esc(e.message)+'</div>');
    toast(e.message,'err');
  });
}
L.render=render;

/* ---------------- 启动 ---------------- */
root.addEventListener('hashchange',()=>{var p=location.hash.slice(1);if(p&&p!==S.route){S.route=p;render();}});
document.addEventListener('click',e=>{
  if(!e.target.closest('.group-menu')&&!e.target.closest('.group-trigger')){
    document.querySelectorAll('.group-menu').forEach(m=>m.classList.remove('open'));
    document.querySelectorAll('.group-trigger').forEach(b=>b.classList.remove('on'));
  }
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeModal();document.querySelectorAll('.group-menu').forEach(m=>m.classList.remove('open'));}});
root.addEventListener('resize',root.debounce(()=>{Object.keys(charts).forEach(k=>{try{charts[k].resize();}catch(e){}});},180));
(async function(){
  try{var r=await fetch('/api/health',{headers:{Authorization:''}});if(r.ok)ONLINE=true;}catch(e){}
  render();var t=document.getElementById('mode-tip');if(t)t.textContent=modeTip();
})();
})(window);
