<?php
// সাধারণ হেল্পার ফাংশন
const TYPES=['mcq'=>'MCQ','tf'=>'সত্য/মিথ্যা','fill'=>'শূন্যস্থান','short'=>'সংক্ষিপ্ত','creative'=>'সৃজনশীল'];
const LEVELS=['easy'=>'সহজ','medium'=>'মাঝারি','hard'=>'কঠিন'];
const KINDS=['প্রশ্নপত্র','MCQ Set','Model Test','Weekly Exam','Monthly Exam','Final Exam'];
const DEFAULT_PASS='Admin@12345';

function q($s,$a=[]){global $db;$t=$db->prepare($s);$t->execute($a);return $t;}
function h($s){return htmlspecialchars((string)$s,ENT_QUOTES,'UTF-8');}
function bn($s){static $m=['0'=>'০','1'=>'১','2'=>'২','3'=>'৩','4'=>'৪','5'=>'৫','6'=>'৬','7'=>'৭','8'=>'৮','9'=>'৯'];return strtr((string)$s,$m);}
function fmt($x){return rtrim(rtrim(number_format((float)$x,2,'.',''),'0'),'.')?:'0';}
function lbl($i){return mb_substr('কখগঘঙচছজ',(int)$i,1);}
function dmarks($t){return ['mcq'=>1,'tf'=>1,'fill'=>1,'short'=>2,'creative'=>10][$t]??1;}
const DEMO_Q=5;const DEMO_EXAMS=2;
function prem(){$u=me();if(!$u)return false;if($u['role']==='admin')return true;$x=q("select plan,plan_until from users where id=?",[$u['id']])->fetch();return $x&&($x['plan']??'')==='premium'&&(empty($x['plan_until'])||$x['plan_until']>=date('Y-m-d'));}
function upg($m){return '<div class="alert alert-warning noprint">🔒 '.h($m).' — <b>প্রিমিয়াম</b> নিতে অ্যাডমিনের সাথে যোগাযোগ করুন।</div>';}
function me(){return $_SESSION['u']??null;}
function isadm(){$u=me();return $u&&$u['role']==='admin';}
function isstaff(){$u=me();return $u&&in_array($u['role'],['admin','teacher'],true);}
function canq($r){$u=me();return $u&&($u['role']==='admin'||($u['role']==='teacher'&&(int)$r['author']===(int)$u['id']));}
function canset($s){$u=me();return $u&&($u['role']==='admin'||($u['role']==='teacher'&&(int)$s['created_by']===(int)$u['id']));}
function csrf(){return $_SESSION['c']??($_SESSION['c']=bin2hex(random_bytes(16)));}
function chk(){if(!hash_equals(csrf(),(string)($_POST['c']??'')))die('নিরাপত্তা টোকেন মেলেনি — পেজ রিফ্রেশ করে আবার চেষ্টা করুন।');}
function ci($do=''){return '<input type="hidden" name="c" value="'.csrf().'">'.($do?'<input type="hidden" name="do" value="'.h($do).'">':'');}
function need($roles){$u=me();if(!$u||!in_array($u['role'],(array)$roles,true)){flash('এই পেজ দেখতে লগইন/অনুমতি প্রয়োজন।','warning');go('login');}}
function go($p){header("Location: ?p=$p");exit;}
function flash($m,$t='success'){$_SESSION['f'][]=[$t,$m];}
function back(){$r=$_SERVER['HTTP_REFERER']??'';$hh=parse_url($r,PHP_URL_HOST);$me=explode(':',$_SERVER['HTTP_HOST']??'')[0];header('Location: '.($r&&$hh===$me?$r:'?'));exit;}
function lang(){return ($_COOKIE['lg']??'bn')==='en'?'en':'bn';}
function t($bn,$en){return lang()==='bn'?$bn:$en;}
function setting($k,$d=''){static $c=null;if($c===null){$c=array_column(q("select k,v from settings")->fetchAll(),'v','k');}return $c[$k]??$d;}
function setset($k,$v){q("insert or replace into settings(k,v)values(?,?)",[$k,$v]);}
function opts($qid,$order=null){$o=q("select * from question_options where question_id=? order by id",[$qid])->fetchAll();
 if($order){$ord=json_decode($order,true);if(is_array($ord)){$m=[];foreach($o as $x)$m[$x['id']]=$x;$r=[];foreach($ord as $id)if(isset($m[$id])){$r[]=$m[$id];unset($m[$id]);}foreach($m as $x)$r[]=$x;return $r;}}
 return $o;}
function qmarks($e,$qi){if(!empty($e['set_id'])){$m=q("select marks from set_questions where set_id=? and question_id=?",[$e['set_id'],$qi])->fetch();if($m)return (float)$m['marks'];}
 $m=q("select marks from questions where id=?",[$qi])->fetch();return $m?(float)($m['marks']?:1):1;}
