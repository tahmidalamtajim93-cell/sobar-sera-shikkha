<?php
// সবার সেরা শিক্ষা — PHP 8 + SQLite। আপলোড করে ওপেন করলেই ডাটাবেস তৈরি হয়।
// ডিফল্ট অ্যাডমিন: admin@sabar.local / Admin@12345 (লগইনের পরই পাসওয়ার্ড বদলান)
error_reporting(E_ALL);ini_set('display_errors','0');ini_set('log_errors','1');
if(!is_dir(__DIR__.'/data'))@mkdir(__DIR__.'/data',0755,true);
@ini_set('error_log',__DIR__.'/data/error.log');
session_set_cookie_params(['httponly'=>true,'samesite'=>'Lax','secure'=>!empty($_SERVER['HTTPS'])]);
session_start();
header('X-Frame-Options: SAMEORIGIN');header('X-Content-Type-Options: nosniff');header('Referrer-Policy: same-origin');
try{
 $db=new PDO('sqlite:'.__DIR__.'/data/data.sqlite',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
 $db->exec('pragma busy_timeout=5000');
}catch(Throwable $e){http_response_code(500);die('ডাটাবেস চালু করা যায়নি। data/ ফোল্ডারটি writable (755/775) করুন এবং PHP-তে pdo_sqlite চালু আছে কিনা দেখুন।');}
require __DIR__.'/inc/core.php';require __DIR__.'/inc/schema.php';require __DIR__.'/inc/ui.php';
$db->exec("create table if not exists settings(k text primary key,v text)");
if((q("select v from settings where k='ver'")->fetch()['v']??'')!=='2'){migrate();if(!q("select id from users limit 1")->fetch())seed();setset('ver','2');}
// নিষ্ক্রিয়/মুছে ফেলা ব্যবহারকারীর সেশন বাতিল
if(me()){$x=q("select active,role,name from users where id=?",[me()['id']])->fetch();if(!$x||!$x['active']){session_destroy();session_start();}else $_SESSION['u']['role']=$x['role'];}
$u=me();$p=$_GET['p']??'home';$err='';
if(isset($_GET['lg'])){setcookie('lg',$_GET['lg']==='en'?'en':'bn',time()+31536000,'/');back();}
if($p==='logout'){session_destroy();header('Location: ?');exit;}
require __DIR__.'/inc/actions.php';
$u=me();
$map=['home'=>'home','search'=>'bank','login'=>'auth','register'=>'auth','passwd'=>'auth','exams'=>'exam','take'=>'exam','result'=>'exam','board'=>'exam','dash'=>'dash','admin'=>'admin','qnew'=>'qs','qedit'=>'qs','sets'=>'sets','setnew'=>'sets','setedit'=>'sets','paper'=>'paper','csv'=>'admin'];
if($p==='paper'||$p==='csv'){require __DIR__.'/pages/'.$map[$p].'.php';exit;} // প্রিন্ট/CSV: মেনু ছাড়া আলাদা আউটপুট
?><!doctype html><html lang="<?=lang()?>"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title><?=h(setting('inst_name','সবার সেরা শিক্ষা'))?></title>
<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet"><link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;600&display=swap" rel="stylesheet">
<style>body{font-family:'Hind Siliguri','Noto Sans Bengali','Kalpurush','SolaimanLipi',sans-serif;background:#f4f8f6}.hero{background:linear-gradient(135deg,#0f766e,#14b8a6);color:#fff;padding:60px 0}.card{border:0;box-shadow:0 2px 10px #0001}.qc details{background:#f6fbf9;padding:6px 10px;border-radius:6px}.addbar{position:sticky;bottom:0;z-index:5}@media print{.noprint{display:none!important}body{background:#fff}.card{box-shadow:none;border:1px solid #ddd;break-inside:avoid}}</style></head><body>
<nav class="navbar navbar-expand-lg navbar-dark bg-success noprint"><div class="container"><a class="navbar-brand fw-bold" href="?">📚 <?=h(setting('inst_name','সবার সেরা শিক্ষা'))?></a><button class="navbar-toggler" data-bs-toggle="collapse" data-bs-target="#n"><span class="navbar-toggler-icon"></span></button><div id="n" class="collapse navbar-collapse"><ul class="navbar-nav ms-auto align-items-lg-center">
<li class="nav-item"><a class="nav-link" href="?p=search"><?=t('প্রশ্নব্যাংক','Questions')?></a><li class="nav-item"><a class="nav-link" href="?p=exams"><?=t('পরীক্ষা','Exams')?></a><li class="nav-item"><a class="nav-link" href="?p=board"><?=t('লিডারবোর্ড','Leaderboard')?></a>
<?php if(isstaff()):?><li class="nav-item"><a class="nav-link" href="?p=qnew">＋ প্রশ্ন</a><li class="nav-item"><a class="nav-link" href="?p=sets">প্রশ্নপত্র/সেট</a><?php endif?>
<?php if($u):?><li class="nav-item"><a class="nav-link" href="?p=<?=$u['role']==='admin'?'admin':'dash'?>"><?=h($u['name'])?></a><li class="nav-item"><a class="nav-link" href="?p=passwd">🔑</a><li class="nav-item"><a class="nav-link" href="?p=logout"><?=t('লগআউট','Logout')?></a><?php else:?><li class="nav-item"><a class="nav-link" href="?p=login"><?=t('লগইন','Login')?></a><li class="nav-item"><a class="nav-link" href="?p=register"><?=t('নিবন্ধন','Register')?></a><?php endif?>
<li class="nav-item"><a class="nav-link" href="?lg=<?=lang()==='bn'?'en':'bn'?>"><?=lang()==='bn'?'EN':'বাংলা'?></a></ul></div></div></nav>
<?php if($p!=='home')echo '<div class="container pt-3">';
foreach($_SESSION['f']??[] as $f)echo '<div class="alert alert-'.h($f[0]).' noprint">'.h($f[1]).'</div>';$_SESSION['f']=[];
if($p!=='home')echo '</div>';
if(!isset($map[$p])){http_response_code(404);echo '<div class="container py-4"><h4>404 — পেজ পাওয়া যায়নি</h4></div>';}
else require __DIR__.'/pages/'.$map[$p].'.php';
?><footer class="text-center text-muted py-4 noprint">© <?=h(setting('inst_name','সবার সেরা শিক্ষা'))?></footer>
<script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
<script>
document.querySelectorAll('select[data-dep]').forEach(s=>{const p=document.querySelector(s.dataset.dep);if(!p)return;const f=()=>{[...s.options].forEach(o=>{const ok=!o.dataset.p||!p.value||o.dataset.p==p.value;o.hidden=!ok;o.disabled=!ok});if(s.selectedOptions[0]&&s.selectedOptions[0].disabled){s.value='';s.dispatchEvent(new Event('change'))}};p.addEventListener('change',f);f()});
document.querySelectorAll('form[data-confirm]').forEach(f=>f.addEventListener('submit',e=>{if(!confirm(f.dataset.confirm))e.preventDefault()}));
const qt=document.getElementById('qt');if(qt){const D={mcq:1,tf:1,fill:1,short:2,creative:10};const f=()=>document.querySelectorAll('[data-t]').forEach(e=>e.style.display=e.dataset.t.split(',').includes(qt.value)?'':'none');qt.addEventListener('change',()=>{f();const m=document.getElementById('qm');if(m&&!m.dataset.touched)m.value=D[qt.value]});document.getElementById('qm')?.addEventListener('input',e=>e.target.dataset.touched=1);f()}
const sa=document.getElementById('selall');if(sa)sa.addEventListener('change',()=>document.querySelectorAll('.pk').forEach(c=>c.checked=sa.checked));
</script></body></html>
