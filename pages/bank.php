<?php
// প্রশ্নব্যাংক: শ্রেণি/বিষয়/অধ্যায়/ধরন/বোর্ড/সাল অনুযায়ী ফিল্টার + সেট তৈরির জন্য বাছাই
$w=[];$a=[];$staff=isstaff();
if(isadm()){if(!empty($_GET['st'])&&in_array($_GET['st'],['approved','pending'])){$w[]="q.status=?";$a[]=$_GET['st'];}}
elseif($staff){$w[]="(q.status='approved' or q.author=?)";$a[]=$u['id'];}
else $w[]="q.status='approved'";
foreach(['class_id','subject_id','chapter_id','type','level','year'] as $f)if(!empty($_GET[$f])){$w[]="q.$f=?";$a[]=$_GET[$f];}
if(!empty($_GET['board'])){$w[]="q.board like ?";$a[]='%'.$_GET['board'].'%';}
if(!empty($_GET['s'])){$w[]="(q.body like ? or q.answer like ?)";$a[]='%'.$_GET['s'].'%';$a[]='%'.$_GET['s'].'%';}
$wh=$w?'where '.implode(' and ',$w):'';$per=30;$pg=max(1,(int)($_GET['pg']??1));
$tot=(int)q("select count(*) c from questions q $wh",$a)->fetch()['c'];
$rs=q("select q.*,c.name cn,s.name sn,ch.name chn from questions q left join classes c on c.id=q.class_id left join subjects s on s.id=q.subject_id left join chapters ch on ch.id=q.chapter_id $wh order by q.id desc limit $per offset ".(($pg-1)*$per),$a)->fetchAll();
$demo=!prem();if($demo){$rs=array_slice($rs,0,DEMO_Q);}
$qs=$_GET;unset($qs['pg']);$base='?'.http_build_query($qs);
$g=fn($k)=>h($_GET[$k]??'');
?><div class="container py-3">
<form class="row g-2 mb-3 noprint"><input type="hidden" name="p" value="search"><div class="col-12 col-md-6"><input name="s" value="<?=$g('s')?>" class="form-control" placeholder="প্রশ্ন বা উত্তরে খুঁজুন"></div>
<?=cascade('f',$_GET,true,'col-6 col-md-2')?>
<div class="col-6 col-md-2"><select name="type" class="form-select"><option value="">ধরন (সব)</option><?php foreach(TYPES as $k=>$v)echo '<option value="'.$k.'"'.(($_GET['type']??'')===$k?' selected':'').'>'.$v.'</option>'?></select></div>
<div class="col-6 col-md-2"><select name="level" class="form-select"><option value="">কঠিনতা (সব)</option><?php foreach(LEVELS as $k=>$v)echo '<option value="'.$k.'"'.(($_GET['level']??'')===$k?' selected':'').'>'.$v.'</option>'?></select></div>
<div class="col-6 col-md-3"><input name="board" value="<?=$g('board')?>" class="form-control" placeholder="বোর্ড"></div><div class="col-6 col-md-2"><input name="year" value="<?=$g('year')?>" class="form-control" placeholder="সাল"></div>
<?php if(isadm()):?><div class="col-6 col-md-2"><select name="st" class="form-select"><option value="">সব স্ট্যাটাস</option><option value="approved"<?=($_GET['st']??'')==='approved'?' selected':''?>>অনুমোদিত</option><option value="pending"<?=($_GET['st']??'')==='pending'?' selected':''?>>অপেক্ষমাণ</option></select></div><?php endif?>
<div class="col-6 col-md-2"><button class="btn btn-success w-100">🔍 খুঁজুন</button></div></form>
<?php if($demo&&$tot>DEMO_Q)echo upg('ডেমো অ্যাকাউন্টে মাত্র '.bn(DEMO_Q).'টি প্রশ্ন দেখা যায় (মোট '.bn($tot).'টি)')?>
<div class="noprint mb-3 d-flex flex-wrap gap-2 align-items-center"><b><?=bn($tot)?>টি প্রশ্ন</b><?php if(!$demo):?><button class="btn btn-outline-dark btn-sm" onclick="print()">🖨️ প্রিন্ট (প্রশ্ন+উত্তর)</button><button class="btn btn-outline-dark btn-sm" onclick="document.querySelectorAll('details').forEach(e=>e.style.display='none');print()">শুধু প্রশ্ন প্রিন্ট</button><?php endif?>
<?php if($staff):?><label class="ms-auto small"><input type="checkbox" id="selall" class="form-check-input"> এই পেজের সব বাছুন</label><?php endif?></div>
<?php foreach($rs as $r)qcard($r,['tools'=>$staff,'pick'=>$staff]);if(!$rs)echo '<p>কোনো প্রশ্ন পাওয়া যায়নি।</p>';
$np=(int)ceil($tot/$per);if($np>1&&!$demo){echo '<nav class="noprint"><ul class="pagination flex-wrap">';for($i=1;$i<=$np;$i++)echo '<li class="page-item'.($i==$pg?' active':'').'"><a class="page-link" href="'.h($base).'&pg='.$i.'">'.bn($i).'</a></li>';echo '</ul></nav>';}
if($staff):$ms=isadm()?q("select * from exam_sets order by id desc")->fetchAll():q("select * from exam_sets where created_by=? order by id desc",[$u['id']])->fetchAll();?>
<form method="post" action="?" id="addset" class="addbar card p-2 border-success noprint"><?=ci('set_add')?><div class="row g-2 align-items-center"><div class="col-md-4"><select name="set_id" class="form-select"><option value="0">➕ নতুন সেট তৈরি করুন</option><?php foreach($ms as $m)echo '<option value="'.$m['id'].'"'.(($_GET['addto']??'')==$m['id']?' selected':'').'>'.h($m['title']).'</option>'?></select></div>
<div class="col-md-5"><input name="title" class="form-control" placeholder="নতুন সেটের নাম (যেমন: MCQ Set 01)"></div><div class="col-md-3"><button class="btn btn-success w-100">বাছাই করা প্রশ্ন সেটে যোগ করুন</button></div></div></form><?php endif?></div>
