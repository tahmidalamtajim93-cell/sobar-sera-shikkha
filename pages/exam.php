<?php
echo '<div class="container py-3">';
if($p==='exams'){echo '<h4>অনলাইন পরীক্ষা</h4>';
 foreach(q("select e.*,s.name sn from exams e left join subjects s on s.id=e.subject_id where e.active=1 order by e.id desc")->fetchAll() as $e):?>
 <div class="card mb-2"><div class="card-body d-flex justify-content-between align-items-center flex-wrap gap-2"><div><b><?=h($e['title'])?></b><br><small><?=h($e['sn'])?> · <?=bn($e['qcount'])?> প্রশ্ন · <?=bn($e['minutes'])?> মিনিট · নেগেটিভ <?=bn(fmt($e['neg']))?></small></div>
 <div class="d-flex gap-1"><?php if($u):?><form method="post" action="?"><?=ci('start')?><input type="hidden" name="id" value="<?=$e['id']?>"><button class="btn btn-success">শুরু করুন</button></form><?php else:?><a class="btn btn-outline-success" href="?p=login">লগইন করে শুরু করুন</a><?php endif?>
 <?php if(isadm()):?><form method="post" action="?" data-confirm="পরীক্ষাটি তালিকা থেকে সরাবেন? (ফলাফল থাকবে)"><?=ci('exam_off')?><input type="hidden" name="id" value="<?=$e['id']?>"><button class="btn btn-outline-danger">সরান</button></form><?php endif?></div></div></div>
 <?php endforeach;
}elseif($p==='take'){need(['admin','teacher','student']);
 $a=q("select * from attempts where id=? and user_id=? and done=0",[(int)($_GET['id']??0),$u['id']])->fetch();if(!$a)go('dash');$e=q("select * from exams where id=?",[$a['exam_id']])->fetch();$left=max(0,$a['started']+$e['minutes']*60-time());?>
 <div class="sticky-top bg-white p-2 mb-3 shadow-sm"><b><?=h($e['title'])?></b> — ⏱ <span id="tm" class="fw-bold text-danger"></span></div>
 <form method="post" action="?" id="f"><?=ci('submit')?><input type="hidden" name="aid" value="<?=$a['id']?>">
 <?php foreach(json_decode($a['qids'],true) as $n=>$qi){$r=q("select * from questions where id=?",[$qi])->fetch();if(!$r)continue;$o=q("select * from question_options where question_id=? order by random()",[$qi])->fetchAll();?>
 <div class="card mb-3"><div class="card-body"><b><?=bn($n+1)?>. <?=nl2br(h($r['body']))?></b> <small class="text-muted">[<?=bn(fmt(qmarks($e,$qi)))?>]</small><?php foreach($o as $x):?><div class="form-check"><input class="form-check-input" type="radio" name="a[<?=$qi?>]" value="<?=$x['id']?>" id="o<?=$x['id']?>"><label class="form-check-label" for="o<?=$x['id']?>"><?=h($x['txt'])?></label></div><?php endforeach?></div></div><?php }?>
 <button class="btn btn-success w-100">জমা দিন</button></form>
 <script>let s=<?=$left?>;const tm=document.getElementById('tm');let sent=false;const tick=()=>{tm.textContent=Math.floor(Math.max(s,0)/60)+':'+String(Math.max(s,0)%60).padStart(2,'0');if(s<=0&&!sent){sent=true;document.getElementById('f').submit()}};tick();setInterval(()=>{s--;tick()},1000)</script>
<?php }elseif($p==='result'){need(['admin','teacher','student']);
 $a=q("select a.*,e.title,e.neg from attempts a join exams e on e.id=a.exam_id where a.id=? and a.user_id=? and a.done=1",[(int)($_GET['id']??0),$u['id']])->fetch();if(!$a)go('dash');$ans=json_decode($a['answers'],true)?:[];?>
 <div class="card p-4 mb-3 text-center"><h4><?=h($a['title'])?></h4><h2 class="text-success"><?=bn(fmt($a['score']))?><?=$a['total']?' / '.bn(fmt($a['total'])):''?></h2>সঠিক <?=bn($a['correct'])?> · ভুল <?=bn($a['wrong'])?> · নেগেটিভ মার্কিং <?=bn(fmt($a['neg']))?></div><h5>উত্তর পর্যালোচনা</h5>
 <?php foreach(json_decode($a['qids'],true) as $qi){$r=q("select * from questions where id=?",[$qi])->fetch();if(!$r)continue;echo '<div class="card mb-2"><div class="card-body"><b>'.nl2br(h($r['body'])).'</b>';
  foreach(opts($qi) as $i=>$x){$sel=($ans[$qi]??0)==$x['id'];echo '<div class="'.($x['is_correct']?'text-success fw-bold':($sel?'text-danger':'')).'">'.lbl($i).') '.h($x['txt']).($sel?' ← আপনার উত্তর':'').'</div>';}
  echo '<small class="text-muted">'.nl2br(h($r['explain'])).'</small></div></div>';}
}elseif($p==='board'){?><h4>🏆 লিডারবোর্ড</h4><div class="table-responsive"><table class="table bg-white"><tr><th>#<th>নাম<th>পরীক্ষা<th>স্কোর</tr><?php foreach(q("select u.name,e.title,a.score,a.total from attempts a join users u on u.id=a.user_id join exams e on e.id=a.exam_id where a.done=1 order by (case when a.total>0 then a.score/a.total else a.score end) desc,a.score desc limit 20")->fetchAll() as $i=>$r)echo '<tr><td>'.bn($i+1).'<td>'.h($r['name']).'<td>'.h($r['title']).'<td>'.bn(fmt($r['score'])).($r['total']?' / '.bn(fmt($r['total'])):'');?></table></div><?php }
echo '</div>';
