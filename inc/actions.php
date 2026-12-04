<?php
// সব POST অ্যাকশন (প্রতিটিতে CSRF + অনুমতি যাচাই)
function saveopts($qid,$list){global $db;$ex=q("select id from question_options where question_id=? order by id",[$qid])->fetchAll();
 foreach($list as $i=>$it){[$tx,$ok]=$it;if(isset($ex[$i]))q("update question_options set label=?,txt=?,is_correct=? where id=?",[lbl($i),$tx,$ok?1:0,$ex[$i]['id']]);else q("insert into question_options(question_id,label,txt,is_correct)values(?,?,?,?)",[$qid,lbl($i),$tx,$ok?1:0]);}
 for($j=count($list);$j<count($ex);$j++)q("delete from question_options where id=?",[$ex[$j]['id']]);}
function delq($id){q("delete from questions where id=?",[$id]);q("delete from question_options where question_id=?",[$id]);q("delete from set_questions where question_id=?",[$id]);q("delete from bookmarks where question_id=?",[$id]);}
function setrow($id){return q("select * from exam_sets where id=?",[(int)$id])->fetch();}
function pickn(&$g,$n){$n=max(0,min($n,count($g)));return array_splice($g,0,$n);}

function insid($sql,$a){global $db;q($sql,$a);return (int)$db->lastInsertId();}
function qimport($d,&$st){global $db;$cn=trim($d['class']??'');$sn=trim($d['subject']??'');if($cn===''||$sn===''||!is_array($d['questions']??null)){$st['bad']++;return;}
 $c=q("select id from classes where name=?",[$cn])->fetch();$ci=$c?(int)$c['id']:insid("insert into classes(name)values(?)",[$cn]);
 $s=q("select id from subjects where class_id=? and name=?",[$ci,$sn])->fetch();$si=$s?(int)$s['id']:insid("insert into subjects(class_id,name)values(?,?)",[$ci,$sn]);
 $chs=[];$uid=(int)(me()['id']??1);
 foreach($d['questions'] as $x){$ty=$x['type']??'';$lv=array_key_exists($x['level']??'',LEVELS)?$x['level']:'medium';$ans='';$list=[];$mk=1;$ex=trim($x['explain']??'');
  if($ty==='mcq'){$op=array_values(array_filter(array_map('trim',(array)($x['options']??[])),'strlen'));$k=(int)($x['correct']??-1);$body=trim($x['body']??'');if(count($op)<2||$k<0||$k>=count($op)||$body===''){$st['bad']++;continue;}foreach($op as $i=>$t)$list[]=[$t,$i===$k];$ans=$op[$k];}
  elseif($ty==='short'){$body=trim($x['body']??'');$ans=trim($x['answer']??'');$mk=2;if($body===''){$st['bad']++;continue;}}
  elseif($ty==='creative'){$stim=trim($x['stim']??'');$pt=array_values((array)($x['parts']??[]));$mm=[1,2,3,4];$ln=[];foreach($pt as $i=>$t){$t=trim($t);if($t===''||$i>3)continue;$ln[]=lbl($i).') '.$t.' ('.bn($mm[$i]).')';}if($stim===''||count($ln)<4){$st['bad']++;continue;}$body=$stim."\n".implode("\n",$ln);$ans=trim($x['answer']??'');$mk=10;}
  else{$st['bad']++;continue;}
  if(q("select 1 from questions where class_id=? and subject_id=? and body=?",[$ci,$si,$body])->fetch()){$st['dup']++;continue;}
  $ch=trim($x['chapter']??'');$chid=null;if($ch!==''){if(!isset($chs[$ch])){$r=q("select id from chapters where subject_id=? and name=?",[$si,$ch])->fetch();$chs[$ch]=$r?(int)$r['id']:insid("insert into chapters(subject_id,name)values(?,?)",[$si,$ch]);}$chid=$chs[$ch];}
  q("insert into questions(type,body,answer,explain,class_id,subject_id,chapter_id,board,year,level,marks,status,author)values(?,?,?,?,?,?,?,?,?,?,?,'approved',?)",[$ty,$body,$ans,$ex,$ci,$si,$chid,'',null,$lv,$mk,$uid]);$qid=(int)$db->lastInsertId();
  if($list)saveopts($qid,$list);$st['ok']++;}}
if($_SERVER['REQUEST_METHOD']==='POST'){chk();$do=$_POST['do']??'';$u=me();
switch($do){
case 'register':
 $r=($_POST['role']??'')==='teacher'?'teacher':'student';$em=strtolower(trim($_POST['email']??''));$nm=trim($_POST['name']??'');
 if($nm===''||strlen($_POST['pass']??'')<8||!filter_var($em,FILTER_VALIDATE_EMAIL))$err='নাম, ইমেইল ও পাসওয়ার্ড (৮+ অক্ষর) সঠিকভাবে দিন';
 elseif(q("select id from users where email=?",[$em])->fetch())$err='ইমেইল আগে থেকেই আছে';
 else{q("insert into users(name,email,pass,role,active)values(?,?,?,?,?)",[$nm,$em,password_hash($_POST['pass'],PASSWORD_DEFAULT),$r,$r==='teacher'?0:1]);
  flash($r==='teacher'?'নিবন্ধন হয়েছে। অ্যাডমিন অনুমোদন দিলে লগইন করতে পারবেন।':'নিবন্ধন সফল। এখন লগইন করুন।');go('login');}
 $p='register';break;
case 'login':
 $em=strtolower(trim($_POST['email']??''));
 if(q("select count(*) c from logins where email=? and ts>?",[$em,time()-600])->fetch()['c']>=5){$err='অনেকবার ভুল চেষ্টা হয়েছে। ১০ মিনিট পর আবার চেষ্টা করুন।';$p='login';break;}
 $x=q("select * from users where email=?",[$em])->fetch();
 if($x&&password_verify($_POST['pass']??'',$x['pass'])){
  if(!$x['active']){$err='আপনার অ্যাকাউন্ট এখনো অনুমোদিত হয়নি।';$p='login';break;}
  q("delete from logins where email=?",[$em]);session_regenerate_id(true);$_SESSION['u']=['id'=>$x['id'],'name'=>$x['name'],'role'=>$x['role']];go($x['role']==='admin'?'admin':'dash');}
 q("insert into logins values(?,?)",[$em,time()]);$err='ভুল ইমেইল বা পাসওয়ার্ড';$p='login';break;
case 'passwd':
 need(['admin','teacher','student']);$x=q("select * from users where id=?",[$u['id']])->fetch();
 if(!password_verify($_POST['old']??'',$x['pass']))flash('বর্তমান পাসওয়ার্ড ভুল','danger');
 elseif(strlen($_POST['new']??'')<8||$_POST['new']!==($_POST['new2']??''))flash('নতুন পাসওয়ার্ড ৮+ অক্ষর ও দুই ঘরে এক হতে হবে','danger');
 else{q("update users set pass=? where id=?",[password_hash($_POST['new'],PASSWORD_DEFAULT),$u['id']]);flash('পাসওয়ার্ড পরিবর্তন হয়েছে');}
 go('passwd');
case 'saveq':
 need(['admin','teacher']);$id=(int)($_POST['id']??0);$ty=array_key_exists($_POST['type']??'',TYPES)?$_POST['type']:'mcq';$body=trim($_POST['body']??'');
 $ret=$id?'qedit&id='.$id:'qnew';
 $cmk=0;
 if($ty==='creative'){$stim=trim($_POST['cstim']??'');$lines=[];foreach(($_POST['cp']??[]) as $i=>$tx){$tx=trim($tx);$i=(int)$i;if($tx===''||$i<0||$i>3)continue;$m=(float)($_POST['cm'][$i]??0);if($m<0)$m=0;$cmk+=$m;$lines[]=lbl($i).') '.$tx.($m>0?' ('.bn(fmt($m)).')':'');}
  if($stim===''||!$lines){flash('সৃজনশীলে উদ্দীপক এবং কমপক্ষে একটি অংশ (ক/খ/গ/ঘ) দিন','danger');go($ret);}
  $body=$stim."\n".implode("\n",$lines);}
 if($body===''||!(int)($_POST['class_id']??0)||!(int)($_POST['subject_id']??0)){flash('প্রশ্ন, শ্রেণি ও বিষয় আবশ্যক','danger');go($ret);}
 $list=[];
 if($ty==='mcq'){foreach(($_POST['opt']??[]) as $i=>$tx){$tx=trim($tx);if($tx!=='')$list[]=[$tx,(int)$i===(int)($_POST['correct']??-1)];}
  $nc=count(array_filter($list,fn($z)=>$z[1]));if(count($list)<2||$nc!==1){flash('MCQ-তে কমপক্ষে ২টি অপশন দিন এবং সঠিক উত্তর হিসেবে একটি পূর্ণ অপশন বাছুন','danger');go($ret);}
  $ans=array_values(array_filter($list,fn($z)=>$z[1]))[0][0];}
 elseif($ty==='tf'){$t=(int)($_POST['tf']??0);$list=[['সত্য',$t===0],['মিথ্যা',$t===1]];$ans=$list[$t][0];}
 else $ans=trim($_POST['answer']??'');
 $mk=(float)($_POST['marks']??0);if($ty==='creative'&&$cmk>0)$mk=$cmk;if($mk<=0)$mk=dmarks($ty);$lv=array_key_exists($_POST['level']??'',LEVELS)?$_POST['level']:'medium';
 $vals=[$ty,$body,$ans,trim($_POST['explain']??''),(int)$_POST['class_id'],(int)$_POST['subject_id'],(int)($_POST['chapter_id']??0)?:null,trim($_POST['board']??''),(int)($_POST['year']??0)?:null,$lv,$mk];
 if($id){$old=q("select * from questions where id=?",[$id])->fetch();if(!$old||!canq($old)){flash('অনুমতি নেই','danger');go('search');}
  q("update questions set type=?,body=?,answer=?,explain=?,class_id=?,subject_id=?,chapter_id=?,board=?,year=?,level=?,marks=?,status=? where id=?",array_merge($vals,[isadm()?$old['status']:'pending',$id]));}
 else{q("insert into questions(type,body,answer,explain,class_id,subject_id,chapter_id,board,year,level,marks,status,author)values(?,?,?,?,?,?,?,?,?,?,?,?,?)",array_merge($vals,[isadm()?'approved':'pending',$u['id']]));$id=(int)$db->lastInsertId();}
 if($list)saveopts($id,$list);else q("delete from question_options where question_id=?",[$id]);
 flash(isadm()?'প্রশ্ন সংরক্ষিত হয়েছে':'প্রশ্ন সংরক্ষিত হয়েছে — অ্যাডমিন অনুমোদনের অপেক্ষায়');go('search&s=');
case 'delq':need(['admin','teacher']);$r=q("select * from questions where id=?",[(int)$_POST['id']])->fetch();if($r&&canq($r)){delq($r['id']);flash('প্রশ্ন মুছে ফেলা হয়েছে');}back();
case 'approve':need('admin');q("update questions set status='approved' where id=?",[(int)$_POST['id']]);flash('অনুমোদিত');back();
case 'deluser':need('admin');$i=(int)$_POST['id'];if($i!=1&&$i!=$u['id']){q("delete from users where id=?",[$i]);flash('ব্যবহারকারী মুছে ফেলা হয়েছে');}back();
case 'setplan':need('admin');$i=(int)$_POST['id'];$pl=($_POST['plan']??'')==='premium'?'premium':'free';$un=preg_match('/^\d{4}-\d{2}-\d{2}$/',$_POST['until']??'')?$_POST['until']:null;q("update users set plan=?,plan_until=? where id=?",[$pl,$pl==='premium'?$un:null,$i]);flash('প্ল্যান আপডেট হয়েছে');back();
case 'import':need('admin');@set_time_limit(300);$st=['ok'=>0,'dup'=>0,'bad'=>0];$fs=$_FILES['jf']??null;$n=0;
 if($fs&&is_array($fs['tmp_name'])){foreach($fs['tmp_name'] as $i=>$tmp){if(!is_uploaded_file($tmp)||$fs['error'][$i]!==UPLOAD_ERR_OK)continue;$j=json_decode((string)file_get_contents($tmp),true);if(!is_array($j)){flash($fs['name'][$i].': বৈধ JSON নয়','danger');continue;}
  if(isset($j['questions']))$j=[$j];$db->beginTransaction();try{foreach($j as $d)if(is_array($d))qimport($d,$st);$db->commit();$n++;}catch(Throwable $e){$db->rollBack();flash($fs['name'][$i].': ইমপোর্ট ব্যর্থ — '.$e->getMessage(),'danger');}}}
 flash($n?('ইমপোর্ট শেষ: নতুন '.bn($st['ok']).'টি প্রশ্ন যোগ হয়েছে, '.bn($st['dup']).'টি আগে থেকেই ছিল, '.bn($st['bad']).'টি ত্রুটিপূর্ণ বাদ।'):'কোনো ফাইল ইমপোর্ট হয়নি','warning');go('admin&t=import');
case 'toguser':need('admin');$i=(int)$_POST['id'];if($i!=1&&$i!=$u['id'])q("update users set active=1-coalesce(active,1) where id=?",[$i]);back();
case 'notice':need('admin');if(trim($_POST['title']??'')!=='')q("insert into notices(title,body)values(?,?)",[trim($_POST['title']),trim($_POST['body']??'')]);flash('নোটিশ যোগ হয়েছে');back();
case 'delnotice':need('admin');q("delete from notices where id=?",[(int)$_POST['id']]);back();
case 'exam':need('admin');if(trim($_POST['title']??'')!==''&&(int)$_POST['subject_id']){q("insert into exams(title,subject_id,qcount,minutes,neg)values(?,?,?,?,?)",[trim($_POST['title']),(int)$_POST['subject_id'],max(1,(int)$_POST['qcount']),max(1,(int)$_POST['minutes']),max(0,(float)$_POST['neg'])]);flash('পরীক্ষা তৈরি হয়েছে');}back();
case 'exam_off':need(['admin','teacher']);q("update exams set active=0 where id=?",[(int)$_POST['id']]);q("update exam_sets set online=0 where id=(select set_id from exams where id=?)",[(int)$_POST['id']]);back();
case 'class':need('admin');if(trim($_POST['name']??'')!=='')q("insert into classes(name)values(?)",[trim($_POST['name'])]);back();
case 'subject':need('admin');if(trim($_POST['name']??'')!==''&&(int)$_POST['class_id'])q("insert into subjects(class_id,name)values(?,?)",[(int)$_POST['class_id'],trim($_POST['name'])]);back();
case 'chapter':need('admin');if(trim($_POST['name']??'')!==''&&(int)$_POST['subject_id'])q("insert into chapters(subject_id,name)values(?,?)",[(int)$_POST['subject_id'],trim($_POST['name'])]);back();
case 'settings':need('admin');
 setset('inst_name',trim($_POST['inst_name']??''));setset('inst_addr',trim($_POST['inst_addr']??''));setset('instr',trim($_POST['instr']??''));
 if(!empty($_POST['rmlogo']))setset('inst_logo','');
 if(!empty($_FILES['logo']['tmp_name'])&&is_uploaded_file($_FILES['logo']['tmp_name'])){$f=$_FILES['logo']['tmp_name'];$mi=function_exists('mime_content_type')?mime_content_type($f):'';
  if($_FILES['logo']['size']>400000)flash('লোগো ৪০০KB-এর বেশি হতে পারবে না','danger');
  elseif(!in_array($mi,['image/png','image/jpeg','image/gif','image/webp'],true))flash('লোগো PNG/JPG/GIF/WEBP হতে হবে','danger');
  else setset('inst_logo','data:'.$mi.';base64,'.base64_encode(file_get_contents($f)));}
 flash('সেটিংস সংরক্ষিত');go('admin&t=settings');
case 'bm':need(['admin','teacher','student']);$i=(int)$_POST['id'];if(q("select 1 from bookmarks where user_id=? and question_id=?",[$u['id'],$i])->fetch()){q("delete from bookmarks where user_id=? and question_id=?",[$u['id'],$i]);flash('সংরক্ষণ বাতিল');}else{q("insert into bookmarks values(?,?)",[$u['id'],$i]);flash('প্রশ্ন সংরক্ষিত হয়েছে');}back();
case 'start':
 need(['admin','teacher','student']);$e=q("select * from exams where id=? and active=1",[(int)$_POST['id']])->fetch();if(!$e){flash('পরীক্ষা পাওয়া যায়নি','danger');go('exams');}
 if(!prem()&&(int)q("select count(*) c from attempts where user_id=?",[$u['id']])->fetch()['c']>=DEMO_EXAMS){flash('ডেমো অ্যাকাউন্টে সর্বোচ্চ '.bn(DEMO_EXAMS).'টি পরীক্ষা দেওয়া যায়। আনলিমিটেড পরীক্ষার জন্য প্রিমিয়াম নিন — অ্যাডমিনের সাথে যোগাযোগ করুন।','warning');go('exams');}
 if($e['set_id'])$ids=array_column(q("select sq.question_id id from set_questions sq join questions q on q.id=sq.question_id where sq.set_id=? and q.type in('mcq','tf') order by sq.pos,sq.rowid",[$e['set_id']])->fetchAll(),'id');
 else $ids=array_column(q("select id from questions where type in('mcq','tf') and status='approved' and subject_id=? order by random() limit ?",[$e['subject_id'],$e['qcount']])->fetchAll(),'id');
 if(!$ids){flash('এই পরীক্ষায় কোনো MCQ প্রশ্ন নেই','danger');go('exams');}
 q("insert into attempts(exam_id,user_id,qids,started)values(?,?,?,?)",[$e['id'],$u['id'],json_encode($ids),time()]);go('take&id='.$db->lastInsertId());
case 'submit':
 need(['admin','teacher','student']);$a=q("select * from attempts where id=? and user_id=? and done=0",[(int)$_POST['aid'],$u['id']])->fetch();if(!$a)go('dash');
 $e=q("select * from exams where id=?",[$a['exam_id']])->fetch();$ids=json_decode($a['qids'],true)?:[];$ans=$_POST['a']??[];$c=0;$w=0;$sc=0.0;$tot=0.0;
 if(time()>$a['started']+$e['minutes']*60+60)$ans=[];
 foreach($ids as $qi){$mk=qmarks($e,$qi);$tot+=$mk;if(!isset($ans[$qi])||$ans[$qi]==='')continue;$ok=q("select is_correct from question_options where id=? and question_id=?",[(int)$ans[$qi],$qi])->fetch();if($ok&&$ok['is_correct']){$c++;$sc+=$mk;}else{$w++;$sc-=$mk*$e['neg'];}}
 q("update attempts set answers=?,score=?,correct=?,wrong=?,total=?,done=1 where id=?",[json_encode($ans),max(0,round($sc,2)),$c,$w,$tot,$a['id']]);go('result&id='.$a['id']);
// ---- প্রশ্নপত্র / MCQ সেট ----
case 'set_new':
 need(['admin','teacher']);$t=trim($_POST['title']??'');if($t===''){flash('সেটের নাম দিন','danger');go('setnew');}
 q("insert into exam_sets(title,kind,instructions,created_by,exam_name)values(?,?,?,?,?)",[$t,in_array($_POST['kind']??'',KINDS)?$_POST['kind']:KINDS[0],setting('instr'),$u['id'],$t]);
 go('setedit&id='.$db->lastInsertId());
case 'set_save':
 need(['admin','teacher']);$s=setrow($_POST['id']);if(!$s||!canset($s))go('sets');
 q("update exam_sets set title=?,kind=?,exam_name=?,class_id=?,subject_id=?,exam_date=?,duration=?,minutes=?,neg=?,full_marks=?,instructions=?,orient=? where id=?",[trim($_POST['title']),in_array($_POST['kind']??'',KINDS)?$_POST['kind']:KINDS[0],trim($_POST['exam_name']??''),(int)$_POST['class_id']?:null,(int)$_POST['subject_id']?:null,trim($_POST['exam_date']??''),trim($_POST['duration']??''),max(1,(int)($_POST['minutes']??20)),max(0,(float)($_POST['neg']??0)),(float)($_POST['full_marks']??0)?:null,trim($_POST['instructions']??''),($_POST['orient']??'')==='landscape'?'landscape':'portrait',$s['id']]);
 flash('সেট সংরক্ষিত');go('setedit&id='.$s['id']);
case 'set_add':
 need(['admin','teacher']);$ids=array_map('intval',(array)($_POST['qs']??[]));if(!$ids){flash('কোনো প্রশ্ন বাছা হয়নি','danger');back();}
 $sid=(int)($_POST['set_id']??0);if(!$sid){$t=trim($_POST['title']??'');if($t===''){flash('বিদ্যমান সেট বাছুন অথবা নতুন সেটের নাম দিন','danger');back();}
  q("insert into exam_sets(title,exam_name,instructions,created_by)values(?,?,?,?)",[$t,$t,setting('instr'),$u['id']]);$sid=(int)$db->lastInsertId();}
 $s=setrow($sid);if(!$s||!canset($s))go('sets');$pos=(int)q("select coalesce(max(pos),0) m from set_questions where set_id=?",[$sid])->fetch()['m'];$n=0;
 foreach($ids as $qi){$r=q("select * from questions where id=?",[$qi])->fetch();if(!$r||($r['status']!=='approved'&&!canq($r)))continue;
  if(q("insert or ignore into set_questions(set_id,question_id,marks,pos)values(?,?,?,?)",[$sid,$qi,$r['marks']?:1,++$pos])->rowCount())$n++;}
 flash(bn($n).'টি প্রশ্ন সেটে যোগ হয়েছে');go('setedit&id='.$sid);
case 'set_rm':need(['admin','teacher']);$s=setrow($_POST['set_id']);if($s&&canset($s))q("delete from set_questions where set_id=? and question_id=?",[$s['id'],(int)$_POST['qid']]);back();
case 'set_marks':
 need(['admin','teacher']);$s=setrow($_POST['set_id']);if(!$s||!canset($s))go('sets');
 foreach(($_POST['marks']??[]) as $qi=>$m)q("update set_questions set marks=?,pos=? where set_id=? and question_id=?",[max(0.25,(float)$m),(int)($_POST['pos'][$qi]??0),$s['id'],(int)$qi]);
 flash('নম্বর ও ক্রম হালনাগাদ হয়েছে');go('setedit&id='.$s['id']);
case 'set_shuffle':
 need(['admin','teacher']);$s=setrow($_POST['set_id']);if(!$s||!canset($s))go('sets');
 $rows=q("select question_id from set_questions where set_id=? order by pos,rowid",[$s['id']])->fetchAll();shuffle($rows);foreach($rows as $i=>$r)q("update set_questions set pos=? where set_id=? and question_id=?",[$i+1,$s['id'],$r['question_id']]);
 if(!empty($_POST['opts']))foreach($rows as $r){$o=array_column(opts($r['question_id']),'id');if(count($o)>1){shuffle($o);q("update set_questions set opt_order=? where set_id=? and question_id=?",[json_encode($o),$s['id'],$r['question_id']]);}}
 flash('প্রশ্ন'.(!empty($_POST['opts'])?' ও অপশনের':'').' ক্রম এলোমেলো করা হয়েছে');go('setedit&id='.$s['id']);
case 'set_del':
 need(['admin','teacher']);$s=setrow($_POST['id']);if($s&&canset($s)){q("update exams set active=0 where set_id=?",[$s['id']]);q("delete from set_questions where set_id=?",[$s['id']]);q("delete from exam_sets where id=?",[$s['id']]);flash('সেট মুছে ফেলা হয়েছে');}go('sets');
case 'set_online':
 need(['admin','teacher']);$s=setrow($_POST['id']);if(!$s||!canset($s))go('sets');
 if(!empty($_POST['on'])){$n=q("select count(*) c from set_questions sq join questions q on q.id=sq.question_id where sq.set_id=? and q.type in('mcq','tf')",[$s['id']])->fetch()['c'];
  if(!$n){flash('অনলাইন পরীক্ষার জন্য সেটে অন্তত একটি MCQ/সত্য-মিথ্যা প্রশ্ন লাগবে','danger');go('setedit&id='.$s['id']);}
  $ex=q("select id from exams where set_id=?",[$s['id']])->fetch();
  if($ex)q("update exams set title=?,subject_id=?,qcount=?,minutes=?,neg=?,active=1 where id=?",[$s['title'],$s['subject_id'],$n,$s['minutes'],$s['neg'],$ex['id']]);
  else q("insert into exams(title,subject_id,qcount,minutes,neg,set_id,active)values(?,?,?,?,?,?,1)",[$s['title'],$s['subject_id'],$n,$s['minutes'],$s['neg'],$s['id']]);
  q("update exam_sets set online=1 where id=?",[$s['id']]);flash('সেটটি অনলাইন পরীক্ষা হিসেবে চালু হয়েছে');}
 else{q("update exams set active=0 where set_id=?",[$s['id']]);q("update exam_sets set online=0 where id=?",[$s['id']]);flash('অনলাইন পরীক্ষা বন্ধ করা হয়েছে');}
 go('setedit&id='.$s['id']);
case 'set_gen':
 need(['admin','teacher']);$ty=array_key_exists($_POST['type']??'',TYPES)?$_POST['type']:'mcq';$n=max(1,min(200,(int)$_POST['n']));$k=max(1,min(20,(int)$_POST['k']));
 $rt=['easy'=>max(0,(int)$_POST['re']),'medium'=>max(0,(int)$_POST['rm']),'hard'=>max(0,(int)$_POST['rh'])];if(!array_sum($rt))$rt=['easy'=>1,'medium'=>1,'hard'=>1];
 $title=trim($_POST['title']??'');if($title===''||!(int)$_POST['subject_id']){flash('সেটের নাম ও বিষয় আবশ্যক','danger');go('setnew');}
 $w=["status='approved'","type=?","subject_id=?"];$a=[$ty,(int)$_POST['subject_id']];if((int)($_POST['chapter_id']??0)){$w[]="chapter_id=?";$a[]=(int)$_POST['chapter_id'];}
 if((int)($_POST['class_id']??0)){$w[]="class_id=?";$a[]=(int)$_POST['class_id'];}
 $pool=q("select id,level,marks from questions where ".implode(' and ',$w),$a)->fetchAll();
 if(!$pool){flash('এই শর্তে কোনো অনুমোদিত প্রশ্ন নেই','danger');go('setnew');}
 $used=[];$made=[];$warn=false;$mkfix=(float)($_POST['marks']??0);$distinct=!empty($_POST['distinct']);
 for($i=1;$i<=$k;$i++){
  $av=$pool;if($distinct){$free=array_values(array_filter($pool,fn($x)=>!isset($used[$x['id']])));if(count($free)>=min($n,count($pool)))$av=$free;else $warn=true;}
  shuffle($av);$g=['easy'=>[],'medium'=>[],'hard'=>[]];foreach($av as $x)$g[isset($g[$x['level']])?$x['level']:'medium'][]=$x;
  $sum=array_sum($rt);$cnt=['easy'=>(int)round($n*$rt['easy']/$sum),'hard'=>(int)round($n*$rt['hard']/$sum)];$cnt['medium']=max(0,$n-$cnt['easy']-$cnt['hard']);
  $sel=[];foreach($cnt as $lv=>$c)$sel=array_merge($sel,pickn($g[$lv],$c));
  if(count($sel)<$n){$rest=array_merge($g['easy'],$g['medium'],$g['hard']);shuffle($rest);$sel=array_merge($sel,pickn($rest,$n-count($sel)));}
  if(count($sel)<$n)$warn=true;
  if(!empty($_POST['shufq']))shuffle($sel);
  $t=$title.($k>1?' — সেট '.bn(sprintf('%02d',$i)):'');
  q("insert into exam_sets(title,kind,exam_name,class_id,subject_id,instructions,created_by)values(?,?,?,?,?,?,?)",[$t,in_array($_POST['kind']??'',KINDS)?$_POST['kind']:KINDS[0],$t,(int)($_POST['class_id']??0)?:null,(int)$_POST['subject_id'],setting('instr'),$u['id']]);
  $sid=(int)$db->lastInsertId();$made[]=$sid;
  foreach($sel as $pi=>$x){$used[$x['id']]=1;$oo=null;if(!empty($_POST['shufo'])){$o=array_column(opts($x['id']),'id');if(count($o)>1){shuffle($o);$oo=json_encode($o);}}
   q("insert into set_questions(set_id,question_id,marks,pos,opt_order)values(?,?,?,?,?)",[$sid,$x['id'],$mkfix>0?$mkfix:($x['marks']?:1),$pi+1,$oo]);}
 }
 flash(bn(count($made)).'টি সেট তৈরি হয়েছে'.($warn?' (সতর্কতা: পর্যাপ্ত আলাদা প্রশ্ন না থাকায় কিছু প্রশ্ন একাধিক সেটে এসেছে বা সংখ্যা কম)':''),$warn?'warning':'success');
 go(count($made)==1?'setedit&id='.$made[0]:'sets');
}}
