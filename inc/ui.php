<?php
// UI হেল্পার: শ্রেণি>বিষয়>অধ্যায় ড্রপডাউন, প্রশ্ন কার্ড, প্রশ্ন ফর্ম
function cascade($pre,$v=[],$filter=false,$col='col-md-4'){
 $cl=q("select * from classes order by id")->fetchAll();$sb=q("select * from subjects order by id")->fetchAll();$ch=q("select * from chapters order by id")->fetchAll();
 $r=$filter?'':' required';$o='<div class="'.$col.'"><select name="class_id" id="'.$pre.'c" class="form-select"'.$r.'><option value="">শ্রেণি'.($filter?' (সব)':' নির্বাচন').'</option>';
 foreach($cl as $x)$o.='<option value="'.$x['id'].'"'.(($v['class_id']??'')==$x['id']?' selected':'').'>'.h($x['name']).'</option>';
 $o.='</select></div><div class="'.$col.'"><select name="subject_id" id="'.$pre.'s" data-dep="#'.$pre.'c" class="form-select"'.$r.'><option value="">বিষয়'.($filter?' (সব)':' নির্বাচন').'</option>';
 foreach($sb as $x)$o.='<option data-p="'.$x['class_id'].'" value="'.$x['id'].'"'.(($v['subject_id']??'')==$x['id']?' selected':'').'>'.h($x['name']).'</option>';
 $o.='</select></div><div class="'.$col.'"><select name="chapter_id" id="'.$pre.'h" data-dep="#'.$pre.'s" class="form-select"><option value="">অধ্যায় (সব/নির্দিষ্ট নয়)</option>';
 foreach($ch as $x)$o.='<option data-p="'.$x['subject_id'].'" value="'.$x['id'].'"'.(($v['chapter_id']??'')==$x['id']?' selected':'').'>'.h($x['name']).'</option>';
 return $o.'</select></div>';}

function qcard($r,$o=[]){$o+=['ans'=>true,'tools'=>false,'pick'=>false];$u=me();$ops=opts($r['id']);
 echo '<div class="card mb-3 qc"><div class="card-body"><div class="d-flex gap-2">';
 if($o['pick'])echo '<div><input type="checkbox" class="form-check-input pk" name="qs[]" value="'.$r['id'].'" form="addset"></div>';
 echo '<div class="flex-grow-1"><div class="small text-muted mb-1">'.h($r['cn']??'').' › '.h($r['sn']??'').(!empty($r['chn'])?' › '.h($r['chn']):'').' · <span class="badge bg-info text-dark">'.h(TYPES[$r['type']]??$r['type']).'</span> '.h($r['board']).' '.h($r['year']).' · '.h(LEVELS[$r['level']]??$r['level']).' · নম্বর '.h(fmt($r['marks']??1)).($r['status']!=='approved'?' · <span class="badge bg-warning text-dark">অনুমোদন বাকি</span>':'').'</div>';
 echo '<div class="fw-semibold">'.nl2br(h($r['body'])).'</div>';
 foreach($ops as $i=>$x)echo '<div class="'.($o['ans']&&$x['is_correct']?'text-success fw-bold':'').'">'.lbl($i).') '.h($x['txt']).'</div>';
 if($o['ans'])echo '<details class="mt-2"><summary>উত্তর ও ব্যাখ্যা</summary><b>'.nl2br(h($r['answer'])).'</b><br>'.nl2br(h($r['explain'])).'</details>';
 echo '<div class="noprint mt-2 d-flex flex-wrap gap-1">';
 if($u)echo '<form method="post" action="?">'.ci('bm').'<input type="hidden" name="id" value="'.$r['id'].'"><button class="btn btn-sm btn-outline-success">🔖 সংরক্ষণ</button></form>';
 if($o['tools']&&canq($r)){echo '<a class="btn btn-sm btn-outline-primary" href="?p=qedit&id='.$r['id'].'">✏️ সম্পাদনা</a><form method="post" action="?" data-confirm="প্রশ্নটি মুছে ফেলবেন?">'.ci('delq').'<input type="hidden" name="id" value="'.$r['id'].'"><button class="btn btn-sm btn-outline-danger">🗑 মুছুন</button></form>';
  if(isadm()&&$r['status']!=='approved')echo '<form method="post" action="?">'.ci('approve').'<input type="hidden" name="id" value="'.$r['id'].'"><button class="btn btn-sm btn-success">✔ অনুমোদন</button></form>';}
 echo '</div></div></div></div></div>';}

function qform($r=null){$ops=$r?opts($r['id']):[];$ty=$r['type']??'mcq';$ci=0;foreach($ops as $i=>$x)if($x['is_correct'])$ci=$i;
 ?><div class="card p-3"><h5><?=$r?'প্রশ্ন সম্পাদনা':'নতুন প্রশ্ন যোগ করুন'?><?=(!isadm())?' <small class="text-muted">(অ্যাডমিন অনুমোদনের পর ব্যাংকে প্রকাশ হবে)</small>':''?></h5>
 <form method="post" action="?"><?=ci('saveq')?><input type="hidden" name="id" value="<?=$r['id']??0?>"><div class="row g-2">
 <div class="col-md-4"><label class="form-label small mb-0">প্রশ্নের ধরন</label><select name="type" id="qt" class="form-select"><?php foreach(TYPES as $k=>$v)echo '<option value="'.$k.'"'.($ty===$k?' selected':'').'>'.$v.'</option>'?></select></div>
 <div class="col-md-4"><label class="form-label small mb-0">কঠিনতা</label><select name="level" class="form-select"><?php foreach(LEVELS as $k=>$v)echo '<option value="'.$k.'"'.(($r['level']??'medium')===$k?' selected':'').'>'.$v.'</option>'?></select></div>
 <div class="col-md-4"><label class="form-label small mb-0">নম্বর</label><input name="marks" id="qm" type="number" step="0.25" min="0.25" class="form-control" value="<?=h(fmt($r['marks']??1))?>"></div>
 <?=cascade('q',$r??[])?>
 <div class="col-12"><label class="form-label small mb-0">প্রশ্ন <span data-t="creative" class="text-muted">(সৃজনশীলে উদ্দীপক ও ক/খ/গ/ঘ অংশ নতুন লাইনে লিখুন)</span></label><textarea name="body" rows="3" class="form-control" required><?=h($r['body']??'')?></textarea></div>
 <?php for($i=0;$i<4;$i++)echo '<div class="col-md-6" data-t="mcq"><div class="input-group"><div class="input-group-text"><input type="radio" name="correct" value="'.$i.'"'.($i==$ci?' checked':'').' title="সঠিক উত্তর"></div><span class="input-group-text">'.lbl($i).'</span><input name="opt[]" class="form-control" placeholder="অপশন '.lbl($i).'" value="'.h($ops[$i]['txt']??'').'"></div></div>'?>
 <div class="col-12" data-t="tf"><label class="form-label small mb-0">সঠিক উত্তর</label><select name="tf" class="form-select"><option value="0"<?=$ci==0?' selected':''?>>সত্য</option><option value="1"<?=$ci==1?' selected':''?>>মিথ্যা</option></select></div>
 <div class="col-12" data-t="fill,short,creative"><label class="form-label small mb-0">আদর্শ উত্তর</label><textarea name="answer" rows="2" class="form-control"><?=h(in_array($ty,['mcq','tf'])?'':($r['answer']??''))?></textarea></div>
 <div class="col-12"><label class="form-label small mb-0">ব্যাখ্যা</label><textarea name="explain" rows="2" class="form-control"><?=h($r['explain']??'')?></textarea></div>
 <div class="col-md-6"><input name="board" class="form-control" placeholder="বোর্ড (যেমন ঢাকা বোর্ড)" value="<?=h($r['board']??'')?>"></div><div class="col-md-6"><input name="year" type="number" class="form-control" placeholder="সাল" value="<?=h($r['year']??'')?>"></div>
 </div><button class="btn btn-success mt-3">💾 সংরক্ষণ</button> <a class="btn btn-outline-secondary mt-3" href="?p=search">বাতিল</a></form></div><?php }
