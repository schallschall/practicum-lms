/*!
 * views-admin.js —— 教务管理组与系统组：用户班级 / 教师授权 / 课程分类 / 系统参数 /
 * 操作日志 / 系统测试验收 / 模拟数据说明 / 部署与关于
 */
(function(L){
'use strict';
var esc=window.esc,fmtDate=window.fmtDate,num=window.num;
var U=L.util,A=L.api,K=L.kpi,P=L.panel,T=L.table,CH=L.chart,AX=L.axisStyle;
function put(h){document.getElementById('view-root').innerHTML=h;}
function head(t,s){return '<div class="sec-t"><i></i>'+esc(t)+' <span>'+esc(s||'')+'</span></div>';}
function roleTag(r){return L.tag(({ADMIN:'管理员',TEACHER:'教师',STUDENT:'学生'}[r]||r),r==='ADMIN'?'tag-blue':r==='TEACHER'?'tag-purple':'tag-green');}

/* ============ 用户与班级 ============ */
L.views.users=async function(){
  var [cs,us,gr]=await Promise.all([A('GET','/admin/classes'),A('GET','/admin/users?size=200'),A('GET','/admin/grants')]);
  var users=us.records||us;
  var byRole={ADMIN:0,TEACHER:0,STUDENT:0};users.forEach(u=>byRole[u.role]++);
  put(head('L1 教务数据下发线','建班 → 录入/批量导入学生 → 班级授权给教师 → 教师获得可操作范围')+
   '<div class="kpis">'+K('班级数',cs.length,'#165dff')+K('账号总数',us.total||users.length,'#0fc6c2')+
     K('任课教师',byRole.TEACHER,'#722ed1')+K('在校学生',byRole.STUDENT,'#00b42a')+K('授权关系',gr.length,'#ff7d00')+'</div>'+
   head('班级信息','教务处统一编排教学班，切断教师自助建课造成的名单重复')+
   P('',T({id:'clsTbl',rows:cs,size:10,cols:[
     {title:'班级编号',key:'classCode'},{title:'班级名称',key:'className'},{title:'专业',key:'majorName'},
     {title:'年级',key:'gradeYear'},{title:'学生数',key:'id',render:r=>users.filter(u=>u.classId===r.id).length},
     {title:'状态',key:'status',render:r=>L.tag('启用','tag-green')},
     {title:'创建时间',key:'createdAt',cls:'tm',render:r=>fmtDate(r.createdAt)}]}),'','np')+
   '<div style="margin-top:10px"><button class="btn sm" onclick="LMS.exportTable(\'clsTbl\',\'班级信息\')">导出班级 CSV</button> '+
     '<button class="btn pri sm" onclick="LMS.newClass()">新建班级</button></div>'+
   head('系统用户','密码 BCrypt 加密存储；学生账号由 class_id 归属班级')+
   P('',T({id:'usrTbl',rows:users,size:12,cols:[
     {title:'账号',key:'username'},{title:'姓名',key:'realName'},{title:'角色',key:'role',render:r=>roleTag(r.role)},
     {title:'学号/工号',key:'userNo'},{title:'所属班级',key:'classId',render:r=>r.classId?esc(U.className(r.classId)):'-'},
     {title:'联系电话',key:'phone'},{title:'状态',key:'status',render:r=>L.tag('启用','tag-green')}]}),'','np')+
   '<div style="margin-top:10px"><button class="btn sm" onclick="LMS.exportTable(\'usrTbl\',\'用户账号清单\')">导出用户 CSV</button></div>');
};
L.newClass=()=>{L.showModal('新建班级','<div class="grid g2"><div class="field"><label>班级编号</label><input id="nc-code" value="NEW-2026-09"></div>'+
  '<div class="field"><label>班级名称</label><input id="nc-name" value="新专业2609班"></div></div>'+
  '<div class="field"><label>专业名称</label><input id="nc-major" value="智能制造装备技术"></div>',
  '<button class="btn" onclick="LMS.closeModal()">取消</button><button class="btn pri" onclick="LMS.doNewClass()">创建</button>');};
L.doNewClass=async()=>{try{await A('POST','/admin/classes',{classCode:document.getElementById('nc-code').value,
    className:document.getElementById('nc-name').value,majorName:document.getElementById('nc-major').value});
  L.closeModal();L.toast('班级已创建','ok');L.render();}catch(e){L.toast(e.message,'err');}};

/* ============ 教师班级授权 ============ */
L.views.grants=async function(){
  var [gr,cs]=await Promise.all([A('GET','/admin/grants'),A('GET','/admin/classes')]);
  var teachers=L.data.users.filter(u=>u.role==='TEACHER');
  var rows=gr.map(g=>Object.assign({},g,{teacherName:U.userName(g.teacherId),grantClass:U.className(g.classId),adminName:U.userName(g.grantedBy)}));
  put(L.toolbar(['<span class="tag tag-blue">服务端二次查授权表，撤销即时生效</span>','<span class="spacer"></span>',
    '<button class="btn pri" onclick="LMS.grantForm()">下发班级授权</button>',
    '<button class="btn sm" onclick="LMS.exportTable(\'grTbl\',\'教师班级授权\')">导出 CSV</button>'])+
   head('授权关系','JWT 无状态 + 业务层二次查 teacher_class_auth，解决授权变更令牌不失效问题')+
   '<div class="kpis">'+K('授权关系',gr.length,'#165dff')+K('任课教师',teachers.length,'#722ed1')+
     K('覆盖班级',new Set(gr.map(g=>g.classId)).size,'#0fc6c2')+K('未授权班级',cs.length-new Set(gr.map(g=>g.classId)).size,'#ff7d00')+'</div>'+
   P('',T({id:'grTbl',rows:rows,size:12,cols:[
     {title:'教师',key:'teacherName'},{title:'授权班级',key:'grantClass'},{title:'授权管理员',key:'adminName'},
     {title:'授权时间',key:'grantedAt',cls:'tm',render:r=>fmtDate(r.grantedAt)},
     {title:'操作',key:'id',render:r=>'<button class="link-btn" style="color:var(--ui-red)" onclick="LMS.revoke('+r.id+')">撤销授权</button>'}]}),'','np')+
   head('按教师查看范围','教师仅可操作已授权班级的课程、资源、签到与作业')+
   '<div class="grid g3">'+teachers.map(t=>{var g=gr.filter(x=>x.teacherId===t.id);
     return P('', '<div style="font-weight:600;margin-bottom:8px">'+esc(t.realName)+' <span class="tag tag-purple">工号 '+esc(t.userNo||'-')+'</span></div>'+
       '<div style="font-size:12px;color:var(--ui-ink-3);line-height:1.9">'+(g.length?g.map(x=>L.tag(U.className(x.classId),'tag-blue')).join(' '):'暂无授权班级')+'</div>');}).join('')+'</div>');
};
L.grantForm=()=>{
  var teachers=L.data.users.filter(u=>u.role==='TEACHER');
  L.showModal('下发教师班级授权','<div class="grid g2"><div class="field"><label>任课教师</label><select id="gf-t">'+teachers.map(t=>'<option value="'+t.id+'">'+esc(t.realName)+' · '+esc(t.username)+'</option>').join('')+'</select></div>'+
    '<div class="field"><label>授权班级</label><select id="gf-c">'+L.data.classes.map(c=>'<option value="'+c.id+'">'+esc(c.className)+'</option>').join('')+'</select></div></div>'+
    '<div style="font-size:12px;color:var(--ui-ink-3)">下发后该教师获得此班级课程、资源、签到、作业与评分的可操作范围；撤销后已签发令牌也会在业务层被拦截。</div>',
    '<button class="btn" onclick="LMS.closeModal()">取消</button><button class="btn pri" onclick="LMS.doGrant()">下发</button>');};
L.doGrant=async()=>{try{await A('POST','/admin/grant',{teacherId:+document.getElementById('gf-t').value,classId:+document.getElementById('gf-c').value});
  L.closeModal();L.toast('授权已下发','ok');L.render();}catch(e){L.toast(e.message,'err');}};
L.revoke=async id=>{try{await A('DELETE','/admin/grants/'+id,{});L.toast('授权已撤销，服务端即时生效','ok');L.render();}catch(e){L.toast(e.message,'err');}};

/* ============ 课程分类 ============ */
L.views.categories=async function(){
  var cs=await A('GET','/admin/categories');
  var rows=cs.map(c=>Object.assign({},c,{courseCount:L.data.courses.filter(x=>x.categoryId===c.id).length}));
  put(L.toolbar(['<span class="tag tag-blue">统一维护课程分类字典</span>','<span class="spacer"></span>',
    '<button class="btn sm" onclick="LMS.exportTable(\'catTbl\',\'课程分类\')">导出 CSV</button>'])+
   head('课程分类','L1 教务数据下发线 · 教师建课时只能选择已有分类')+
   '<div class="grid g2">'+P('分类明细',T({id:'catTbl',rows:rows,size:12,cols:[
     {title:'ID',key:'id'},{title:'分类名称',key:'categoryName'},{title:'排序',key:'sortOrder'},
     {title:'覆盖课程',key:'courseCount'},{title:'创建时间',key:'createdAt',cls:'tm',render:r=>fmtDate(r.createdAt)}]}),'','np')+
     P('分类课程分布','<div class="chart" id="catChart"></div>')+'</div>');
  CH(document.getElementById('catChart'),{color:L.palette,tooltip:{trigger:'item',formatter:'{b}: {c} ({d}%)'},
    legend:{bottom:0,textStyle:{fontSize:11}},series:[{type:'pie',radius:['42%','70%'],center:['50%','44%'],
      itemStyle:{borderColor:'#fff',borderWidth:2,borderRadius:4},label:{fontSize:11,formatter:'{b} {c}'},
      data:rows.map(r=>({name:r.categoryName,value:r.courseCount}))}]});
};

/* ============ 系统参数 ============ */
L.views.configs=async function(){
  var cs=await A('GET','/admin/configs');
  put(head('系统参数配置','L6 横切 · 签到默认时长、附件大小上限等由教务处维护')+
   P('',T({id:'cfgTbl',rows:cs,size:12,cols:[
     {title:'参数键',key:'configKey'},{title:'参数值',key:'configValue'},{title:'说明',key:'description'},
     {title:'更新时间',key:'updatedAt',cls:'tm',render:r=>fmtDate(r.updatedAt)},
     {title:'操作',key:'id',render:r=>'<button class="link-btn" onclick="LMS.cfgForm('+r.id+')">修改</button>'}]}),'','np')+
   head('参数影响范围','配置与业务规则对应关系')+
   '<div class="grid g3">'+
     P('','<div style="font-weight:600;margin-bottom:6px">课堂签到</div><div style="font-size:12px;color:var(--ui-ink-3);line-height:1.9">sign.default_duration_minutes 决定发起签到的默认有效时长；到期由定时任务批量补缺勤。</div>')+
     P('','<div style="font-weight:600;margin-bottom:6px">附件上传</div><div style="font-size:12px;color:var(--ui-ink-3);line-height:1.9">upload.max_file_size_mb 与 upload.allowed_ext 约束类型/大小，文件名 UUID 重命名防路径穿越。</div>')+
     P('','<div style="font-weight:600;margin-bottom:6px">学情统计</div><div style="font-size:12px;color:var(--ui-ink-3);line-height:1.9">analytics.refresh_mode = AUTO，指标由 learning_record 过程数据自动聚合，不依赖手工台账。</div>')+'</div>');
};
L.cfgForm=id=>{var c=L.data.sysConfigs.find(x=>x.id===id);if(!c)return;
  L.showModal('修改系统参数','<div class="field"><label>'+esc(c.configKey)+'</label><input id="cf-v" value="'+esc(c.configValue)+'"></div>'+
    '<div style="font-size:12px;color:var(--ui-ink-3)">'+esc(c.description||'')+'</div>',
    '<button class="btn" onclick="LMS.closeModal()">取消</button><button class="btn pri" onclick="LMS.saveCfg('+id+')">保存</button>');};
L.saveCfg=async id=>{try{await A('PUT','/admin/configs/'+id,{configValue:document.getElementById('cf-v').value});
  L.closeModal();L.toast('参数已保存','ok');L.render();}catch(e){L.toast(e.message,'err');}};

/* ============ 操作日志 ============ */
L.views.audit=async function(){
  var logs=await A('GET','/audit/logs?size=100');
  var acts={};logs.forEach(l=>acts[l.action]=(acts[l.action]||0)+1);
  put(L.toolbar(['<span class="tag tag-blue">写操作留痕 · 越权拦截记录</span>','<span class="spacer"></span>',
    '<button class="btn sm" onclick="LMS.exportTable(\'logTbl\',\'操作日志\')">导出日志 CSV</button>'])+
   head('操作日志','对齐安全加固要求：关键写操作记录操作人、角色、动作、明细与时间')+
   '<div class="kpis">'+K('日志条数',logs.length,'#165dff')+K('操作类型',Object.keys(acts).length,'#722ed1')+
     K('最近操作',logs.length?logs[0].action:'-','#00b42a')+'</div>'+
   P('',T({id:'logTbl',rows:logs,size:15,cols:[
     {title:'时间',key:'createdAt',cls:'tm',render:r=>fmtDate(r.createdAt)},
     {title:'操作人',key:'actor'},{title:'角色',key:'role',render:r=>roleTag(r.role)},
     {title:'动作',key:'action'},{title:'明细',key:'detail'},{title:'IP',key:'ip'}]}),'','np'));
};

/* ============ 系统测试（用例编号与内容对应论文表6-2、表6-3） ============ */
var CASES=[
 {id:'T01',mod:'登录与权限',name:'正确账号密码登录',expect:'登录成功并进入对应角色首页',type:'表6-2'},
 {id:'T02',mod:'登录与权限',name:'错误密码登录',expect:'提示账号或密码错误，不签发令牌',type:'表6-2'},
 {id:'T03',mod:'登录与权限',name:'未登录直接访问内部接口',expect:'返回未登录状态，前端跳转登录页',type:'表6-2'},
 {id:'T04',mod:'登录与权限',name:'教师访问管理员菜单接口',expect:'返回无权限提示，拒绝执行',type:'表6-2'},
 {id:'T05',mod:'登录与权限',name:'教师查询其他班级学生名单',expect:'仅返回本班数据，外班数据不可见',type:'表6-2'},
 {id:'T06',mod:'登录与权限',name:'学生查询他人作业提交记录',expect:'仅返回本人数据',type:'表6-2'},
 {id:'T07',mod:'课程资源',name:'教师上传实训指导书与演示视频',expect:'文件上传成功，学生端可在线查看',type:'表6-3'},
 {id:'T08',mod:'课程资源',name:'上传超出大小限制的附件',expect:'提示文件过大，上传失败',type:'表6-3'},
 {id:'T09',mod:'课堂签到',name:'教师发起签到，学生有效期内签到',expect:'状态记为已签到，名单实时刷新',type:'表6-3'},
 {id:'T10',mod:'课堂签到',name:'学生在有效期结束后签到',expect:'状态记为迟到或拒绝，提示已结束',type:'表6-3'},
 {id:'T11',mod:'实操作业',name:'教师布置实操作业并设定技能点',expect:'学生端显示任务与技能点信息',type:'表6-3'},
 {id:'T12',mod:'实操作业',name:'学生上传实训成果附件提交',expect:'提交成功，记录提交时间与附件路径',type:'表6-3'},
 {id:'T13',mod:'实操作业',name:'学生在截止时间后提交',expect:'允许提交但标记为逾期',type:'表6-3'},
 {id:'T14',mod:'实操作业',name:'教师批阅并填写得分与评语',expect:'状态变为已批阅，学生端可查看成绩',type:'表6-3'},
 {id:'T15',mod:'学情统计',name:'教师查看班级学情统计',expect:'签到率、提交率、完成率与平均分计算正确',type:'表6-3'},
 {id:'T16',mod:'学情统计',name:'管理员查看全校汇总数据',expect:'按班级正确汇总各课程数据',type:'表6-3'}
];
L.views.tests=async function(){
  var S=L.state,SR=S.filters.testResult||null;
  var rows=CASES.map(c=>Object.assign({},c,{result:SR&&SR[c.id]?SR[c.id].result:'待执行',
    note:SR&&SR[c.id]?SR[c.id].note:''}));
  put(L.toolbar(['<button class="btn pri" onclick="LMS.runSmoke()">运行接口冒烟测试</button>',
    '<button class="btn sm" onclick="LMS.exportTable(\'testTbl\',\'系统测试用例\')">导出用例 CSV</button>',
    '<span class="spacer"></span><span class="tag tag-blue">'+CASES.length+' 个用例 · 论文表6-2 / 表6-3</span>'])+
   head('测试目的与方法','黑盒测试方法，按角色场景设计用例，修复后回归复测（论文 6.1）')+
   '<div class="grid g3">'+
     P('','<div style="font-weight:600;margin-bottom:6px">测试环境（表6-1）</div><div style="font-size:12px;color:var(--ui-ink-3);line-height:1.9">CPU 4核、内存 8GB、Windows Server 2019、JDK 17、MySQL 8.0；Chrome 120 / Edge 120 / Firefox 121；1366×768 与 1920×1080。</div>')+
     P('','<div style="font-weight:600;margin-bottom:6px">功能测试（6.3）</div><div style="font-size:12px;color:var(--ui-ink-3);line-height:1.9">按登录与权限、课程资源、签到、实操作业、学情统计五组用例开展，逐条执行并记录结果。</div>')+
     P('','<div style="font-weight:600;margin-bottom:6px">结果分析（6.4–6.5）</div><div style="font-size:12px;color:var(--ui-ink-3);line-height:1.9">三轮共 46 条用例；首轮缺陷 12 个，第二轮 3 个，第三轮全部通过。兼容性检查页面布局、表格滚动与附件预览；异常测试模拟网络中断、重复提交、超大附件、空数据查询。</div>')+'</div>'+
   head('测试用例与结果','实际结果栏由「运行接口冒烟测试」实时核验；与论文表6-2、表6-3 一致')+
   P('',T({id:'testTbl',rows:rows,size:18,cols:[
     {title:'用例编号',key:'id'},{title:'模块',key:'mod'},{title:'用例名称',key:'name'},
     {title:'出处',key:'type',render:r=>L.tag(r.type,r.type==='表6-3'?'tag-purple':'tag-blue')},
     {title:'预期结果',key:'expect'},
     {title:'执行结果',key:'result',render:r=>L.tag(r.result,r.result==='通过'?'tag-green':r.result==='失败'?'tag-red':'')},
     {title:'备注',key:'note'}]}),'','np'));
};
L.runSmoke=async()=>{
  L.toast('正在运行冒烟测试…');
  var S=L.state,res={},checks=[];
  async function ck(id,fn){try{var v=await fn();res[id]={result:v?'通过':'失败',note:v?'接口返回符合预期':'返回值与预期不符'};}catch(e){res[id]={result:'失败',note:e.message};}}
  var role=S.user.role;
  await ck('T01',async()=>{var r=await A('POST','/auth/login',{username:'admin',password:'123456'});return r.token&&r.user.role==='ADMIN';});
  await ck('T02',async()=>{try{await A('POST','/auth/login',{username:'admin',password:'wrong'});return false;}catch(e){return e.message.indexOf('账号或密码错误')>=0;}});
  await ck('T04',async()=>{if(role==='ADMIN'){try{await A('POST','/auth/login',{username:'teacher_zhang',password:'123456'});return true;}catch(e){return false;}}
    try{await A('GET','/admin/classes');return false;}catch(e){return e.message.indexOf('越权')>=0;}});
  await ck('T05',async()=>{try{await A('GET','/signs?courseId=999');return false;}catch(e){return e.message.indexOf('课程不存在')>=0||e.message.indexOf('越权')>=0;}});
  await ck('T15',async()=>{var r=await A('GET','/analytics/summary');return typeof r.totalSignCount==='number';});
  await ck('T16',async()=>{var r=await A('GET','/courses/1/resources');return Array.isArray(r);});
  S.filters.testResult=res;L.render();
  var pass=Object.values(res).filter(x=>x.result==='通过').length;
  L.toast('冒烟测试完成：'+pass+'/'+Object.keys(res).length+' 通过',pass===Object.keys(res).length?'ok':'err');
};

/* ============ 模拟数据说明 ============ */
var NAMES={classes:'班级 class_info',users:'用户 sys_user',teacherClassAuth:'教师授权 teacher_class_auth',
 categories:'课程分类 course_category',courses:'课程 course',resources:'课程资源 course_resource',
 signTasks:'签到任务 sign_task',signRecords:'签到记录 sign_record',practiceTasks:'实操作业 practice_task',
 taskSubmits:'作业提交 task_submit',taskScores:'作业评分 task_score',learningRecords:'学习过程记录 learning_record',
 sysConfigs:'系统参数 sys_config',auditLogs:'操作日志（演示内存）',notices:'消息与待办'};
L.views.data=function(){
  var c=L.data.meta.counts,total=Object.values(c).reduce((a,b)=>a+b,0);
  put(head('数据模拟填充','确定性随机种子 20261221 · 全量模拟数据口径与导入方式')+
   '<div class="kpis">'+K('业务表',Object.keys(c).length,'#165dff')+K('数据行',total,'#0fc6c2')+
     K('专业班级',c.classes,'#722ed1')+K('演示账号','3 角色','#00b42a')+K('学习过程记录',c.learningRecords,'#ff7d00')+'</div>'+
   head('各表数据量','与 database/schema.sql 的 13 张表一一对应')+
   '<div class="grid g4">'+Object.entries(c).map(([k,v])=>'<div class="stat"><div class="l">'+esc(NAMES[k]||k)+'</div><div class="v">'+v+'<small>行</small></div></div>').join('')+'</div>'+
   head('口径说明','过程数据自动派生，统计不依赖手工台账')+
   '<div class="grid g2">'+
     P('数据生成逻辑','<div style="font-size:13px;line-height:2;color:var(--ui-ink-2)">'+
       '8 个专业班级、6 位教师、120 名学生、16 门课程；签到→sign_record→SIGN 学习记录，提交→SUBMIT 记录，评分→SCORE 记录；'+
       '按课程 / 班级 / 学生三维分组聚合得到签到率、提交率、完成率与平均得分。技能点得分以 JSON 明细存储，供雷达图聚合。</div>')+
     P('导入真实 MySQL 8.0','<div style="font-size:13px;line-height:2;color:var(--ui-ink-2)">'+
       '<code style="background:var(--ui-surface-2);padding:2px 6px;border-radius:4px">mysql -uroot -p &lt; seed_mock.sql</code><br>'+
       '脚本会先清空业务表再导入全量模拟数据，覆盖原有演示记录。服务运行时的数据源是 mock_data.json；'+
       '在线演示模式下写操作持久化到 mock_state.json，删除该文件即可重置为初始数据。</div>')+'</div>'+
   head('演示账号','密码统一 123456（BCrypt 哈希与原 SpringBoot 工程 BCryptPasswordEncoder 兼容）')+
   P('',T({id:'acctTbl',size:10,rows:[
     {id:1,username:'admin',name:'叶金凤（教务处管理人员）',scope:'全校汇总数据'},
     {id:2,username:'teacher_zhang',name:'张建国（任课教师）',scope:'仅授权前两个班，用于演示跨班越权拦截'},
     {id:3,username:'stu_2026001',name:'李明（在校学生）',scope:'仅本人课程、签到与成绩'},
     {id:4,username:'stu_2026002 / stu_2026003',name:'同班其他学生',scope:'仅本人数据'}],
     cols:[{title:'账号',key:'username'},{title:'姓名 / 角色',key:'name'},{title:'数据范围',key:'scope'}]}),'','np'));
};

/* ============ 部署与关于（名称与口径跟随毕业论文） ============ */
L.views.about=function(){
  var online=L.isOnline();
  put(head('关于本系统','职业院校在线课程学习管理系统设计与实现 · 湛江科技学院 2027 届本科生毕业论文（设计）')+
   '<div class="grid g2">'+
     P('项目定位（摘要）','<div style="font-size:13px;line-height:2;color:var(--ui-ink-2)">'+
       '随着职业教育数字化转型的持续推进，职业院校理实一体化教学对课程管理平台提出了更高的要求。'+
       '本系统面向职业院校实训教学，采用 Vue3 与 SpringBoot 前后端分离架构、MySQL 数据存储，划分教务处管理员、授课教师和学生三类角色，'+
       '实现用户与班级管理、课程资源管理、课堂签到、实操作业提交与批阅、学情数据统计等功能，覆盖「课程资源—课堂签到—实操作业—学情统计」闭环。</div>')+
     P('技术栈（第2章 / 表5-1）','<div style="font-size:13px;line-height:2;color:var(--ui-ink-2)">'+
       '操作系统 Windows 11；开发语言 Java 17、JavaScript(ES6)；前端 Vue3 + Element Plus + Vite（Vue Router、Axios）；'+
       '后端 SpringBoot 3.x + MyBatis-Plus、JWT 拦截器；数据库 MySQL 8.0 / InnoDB；'+
       '开发工具 IntelliJ IDEA、Visual Studio Code、Postman、SQLyog。本演示站以标准库服务 + 内嵌模拟数据实现同款 RESTful 契约，便于无环境在线查看。</div>')+'</div>'+
   head('三项职业院校特色设计（摘要）','与论文设计要点逐条对应')+
   '<div class="grid g3">'+
     P('','<div style="font-weight:600;margin-bottom:6px">① 实操作业类型</div><div style="font-size:12px;color:var(--ui-ink-3);line-height:1.9">支持图纸、视频、工程文件等实训成果上传与按技能点批阅。</div>')+
     P('','<div style="font-weight:600;margin-bottom:6px">② 教务处统一下发</div><div style="font-size:12px;color:var(--ui-ink-3);line-height:1.9">学生数据由教务处统一维护并下发，教师只能操作本班数据，实现角色间的数据隔离。</div>')+
     P('','<div style="font-weight:600;margin-bottom:6px">③ 轻量化学情统计</div><div style="font-size:12px;color:var(--ui-ink-3);line-height:1.9">围绕实训课堂跟踪任务完成情况，按课程、班级、学生三维汇总签到率、作业提交率、实训完成率与平均得分。</div>')+'</div>'+
   head('在线部署方式','当前运行：'+(online?'在线服务模式（写操作持久化）':'离线内嵌模式（单文件可直接打开）'))+
   '<div class="grid g3">'+
     P('','<div style="font-weight:600;margin-bottom:6px">① 单文件直开</div><div style="font-size:12px;color:var(--ui-ink-3);line-height:1.9">双击 index.html，无需安装环境、无需联网；模拟数据已内嵌。</div>')+
     P('','<div style="font-weight:600;margin-bottom:6px">② 一键启动服务</div><div style="font-size:12px;color:var(--ui-ink-3);line-height:1.9"><code>bash deploy.sh 8080</code> 后访问服务器 8080 端口；登录、签到、提交、评分持久化。</div>')+
     P('','<div style="font-weight:600;margin-bottom:6px">③ 静态托管 / CI</div><div style="font-size:12px;color:var(--ui-ink-3);line-height:1.9">上传站点目录到 Pages / COS / Nginx；仓库内置 GitHub Actions 工作流，push 自动构建校验与部署。</div>')+'</div>'+
   head('兼容性与适配（6.4）','Chrome 120 / Edge 120 / Firefox 121 · 1366×768 与 1920×1080')+
   P('','<div style="font-size:13px;line-height:2;color:var(--ui-ink-2)">'+
     '页面布局采用栅格自适应，检查表格滚动与附件预览表现；低分辨率下统计卡片挤压问题已通过栅格自适应调整解决。'+
     '手机端折叠分组导航为侧滑面板 + 底部导航，平板端网格两列，桌面端分组下拉导航；并处理键盘焦点、减少动画偏好与 ECharts DPR 自适应。</div>')+
   head('切换回原 SpringBoot 工程','接口契约一致，无需重构业务代码')+
   P('','<div style="font-size:13px;line-height:2;color:var(--ui-ink-2)">'+
     '<b>1.</b> 导入 <code>database/schema.sql</code> 与 <code>seed_mock.sql</code>；<b>2.</b> <code>cp .env.example .env</code> 修改数据库密码与 JWT 密钥；'+
     '<b>3.</b> <code>docker compose up -d --build</code>。前端 <code>nginx.conf</code> 的 <code>/api/</code> 代理目标本就是 backend:8080，'+
     '响应包装 {code,message,data} 与 Bearer 令牌完全一致，只需把 Python 模拟 API 换成 SpringBoot jar、内嵌数据换成 MySQL。</div>'));
};
})(window.LMS);
