<?php
// প্রশ্নপত্র / উত্তরমালা — A4 প্রিন্ট ভিউ (মেনু/সাইডবার ছাড়া)
need(['admin','teacher']);
if(!prem()){flash('প্রশ্নপত্র প্রিন্ট/PDF শুধু প্রিমিয়াম অ্যাকাউন্টে পাওয়া যায়।','warning');go('sets');}
$s=q("select s.*,c.name cn,sb.name sn from exam_sets s left join classes c on c.id=s.class_id left join subjects sb on sb.id=s.subject_id where s.id=?",[(int)($_GET['id']??0)])->fetch();
if(!$s||!canset($s)){flash('সেট পাওয়া যায়নি','danger');go('sets');}
$ans=!empty($_GET['ans']);$exp=!empty($_GET['exp']);$o=($_GET['o']??$s['orient'])==='landscape'?'landscape':'portrait';$sp=in_array($_GET['sp']??'',['0.6','1','1.5','2'],true)?(float)$_GET['sp']:1.0;
$rows=q("select q.*,sq.marks sm,sq.opt_order oo from set_questions sq join questions q on q.id=sq.question_id where sq.set_id=? order by sq.pos,sq.rowid",[$s['id']])->fetchAll();
$tm=array_sum(array_column($rows,'sm'));$full=$s['full_marks']?:$tm;
$secs=['mcq'=>'বহুনির্বাচনি প্রশ্ন','tf'=>'সত্য / মিথ্যা নির্ণয় করো','fill'=>'শূন্যস্থান পূরণ করো','short'=>'সংক্ষিপ্ত প্রশ্ন','creative'=>'সৃজনশীল প্রশ্ন'];
$grp=[];foreach($rows as $r)$grp[$r['type']][]=$r;
$bs=!$ans&&($_GET['st']??'')==='board';$code=mb_substr(trim((string)($_GET['code']??'')),0,6);
$ex=['id'=>$s['id'],'ans'=>$ans?1:0,'exp'=>$exp?1:0,'o'=>$o,'sp'=>$sp,'st'=>$bs?'board':'','code'=>$code];$qs=function($ch)use($ex){return '?'.http_build_query(array_merge(['p'=>'paper'],$ex,$ch));};
$name=$s['exam_name']?:$s['title'];$ins=array_filter(array_map('trim',explode("\n",(string)$s['instructions'])),'strlen');
$date=$s['exam_date']?bn(date('d/m/Y',strtotime($s['exam_date']))):'';
?><!doctype html><html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title><?=h($name)?><?=$ans?' — উত্তরমালা':''?></title>
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
@page{size:A4 <?=$o?>;margin:14mm 12mm 16mm;@bottom-center{content:"পৃষ্ঠা " counter(page) " / " counter(pages);font:11px 'Hind Siliguri','Noto Sans Bengali',sans-serif;color:#444}@bottom-left{content:<?=json_encode(str_replace(["\\n","\r"],' ',setting('inst_name').' · '.$name.($ans?' · উত্তরমালা':'')),JSON_UNESCAPED_UNICODE|JSON_HEX_TAG)?>;font:10px 'Hind Siliguri','Noto Sans Bengali',sans-serif;color:#555}}
*{box-sizing:border-box}body{margin:0;background:#e5e7eb;font-family:'Hind Siliguri','Noto Sans Bengali','Kalpurush','SolaimanLipi',sans-serif;color:#000;font-size:14px;line-height:1.55}
.bar{position:sticky;top:0;z-index:9;background:#14532d;color:#fff;padding:8px 12px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:13px}.bar a,.bar button,.bar select{background:#fff;color:#14532d;border:0;border-radius:4px;padding:4px 10px;text-decoration:none;font:inherit;cursor:pointer}.bar .pr{background:#facc15;font-weight:600}
.sheet{width:<?=$o==='portrait'?'210mm':'297mm'?>;min-height:<?=$o==='portrait'?'297mm':'210mm'?>;margin:12px auto;background:#fff;padding:14mm 12mm 16mm;box-shadow:0 2px 12px #0003}
.hd{text-align:center;border-bottom:2px solid #000;padding-bottom:6px;margin-bottom:8px}.hd img{height:64px;float:left}.hd h1{font-size:22px;margin:0}.hd .ad{font-size:12px}.hd h2{font-size:17px;margin:4px 0 0}
.info{display:flex;flex-wrap:wrap;justify-content:space-between;border-bottom:1px solid #000;padding:4px 0;margin-bottom:6px;gap:4px 14px}.stu{display:flex;gap:18px;margin:8px 0;white-space:nowrap}.stu span{flex:1;border-bottom:1px dotted #000;min-width:0}.stu span:first-child{flex:3}
.ins{border:1px solid #000;padding:4px 10px;margin:6px 0 10px;font-size:13px}.ins b{display:block}.ins ol{margin:2px 0 0 18px;padding:0}
.sec{font-weight:700;font-size:15px;border-bottom:1px solid #000;margin:14px 0 8px;display:flex;justify-content:space-between;break-after:avoid}
.q{margin:0 0 9px;break-inside:avoid}.qh{display:flex;gap:6px}.qh .no{min-width:26px;font-weight:600}.qh .tx{flex:1}.mk{white-space:nowrap;font-weight:600}
.opts{display:grid;grid-template-columns:1fr 1fr;gap:1px 14px;margin:2px 0 0 32px}.sp{border-bottom:1px dotted #bbb}
.key{display:grid;grid-template-columns:repeat(<?=$o==='portrait'?5:8?>,1fr);gap:4px}.key div{border:1px solid #000;padding:3px 6px;text-align:center}
.ex{font-size:12px;color:#333;margin-left:32px}
.bt{display:flex;justify-content:space-between;align-items:center;border:1.5px solid #000;padding:3px 10px;font-weight:700;margin-bottom:3px}.bt .nm{flex:1;text-align:center;font-size:17px}.bt .cd{font-size:13px;display:flex;align-items:center;gap:6px}.bt .cd i{font-style:normal;display:inline-flex;border:1.5px solid #000}.bt .cd i b{min-width:22px;text-align:center;border-right:1px solid #000;padding:0 2px}.bt .cd i b:last-child{border:0}
.bm{display:flex;justify-content:space-between;align-items:center;border:1.5px solid #000;border-top:0;padding:2px 10px;font-weight:600}.bm .sj{font-size:17px;font-weight:700}
.bn{border:1.5px solid #000;border-top:0;padding:3px 8px;font-size:11.5px;margin-bottom:6px}
.bd{column-count:<?=$o==='portrait'?3:4?>;column-gap:7mm;column-rule:1px solid #000;font-size:12.5px;line-height:1.4}.bd .q{margin:0 0 7px}.bd .qh .no{min-width:20px}.bd .mk{display:none}
.ov{display:block!important;margin:2px 0 0 14px!important}.ov div{margin:1px 0}.ci{display:inline-flex;align-items:center;justify-content:center;width:1.45em;height:1.45em;border:1px solid #000;border-radius:50%;font-size:.85em;margin-right:3px}
<?=$o==='landscape'&&!$ans?'.body2{column-count:2;column-gap:12mm}.body2 .sec{column-span:none}':''?>
@media print{body{background:#fff}.bar{display:none!important}.sheet{margin:0;box-shadow:none;width:auto;min-height:0;padding:0}}
@media(max-width:800px){.sheet{width:auto;margin:0;padding:10px}.opts{grid-template-columns:1fr}.key{grid-template-columns:repeat(3,1fr)}}
</style></head><body>
<div class="bar"><a href="?p=setedit&id=<?=$s['id']?>">← সম্পাদনা</a>
<a href="<?=h($qs(['ans'=>0]))?>"<?=!$ans?' style="font-weight:700"':''?>>প্রশ্নপত্র</a><a href="<?=h($qs(['ans'=>1]))?>"<?=$ans?' style="font-weight:700"':''?>>উত্তরমালা</a>
<?php if($ans):?><a href="<?=h($qs(['exp'=>$exp?0:1]))?>"><?=$exp?'ব্যাখ্যা বন্ধ':'ব্যাখ্যা সহ'?></a><?php endif?>
<a href="<?=h($qs(['o'=>$o==='portrait'?'landscape':'portrait']))?>"><?=$o==='portrait'?'↔ Landscape':'↕ Portrait'?></a>
<?php if(!$ans):?><select onchange="location=this.value" title="উত্তর লেখার জায়গা"><?php foreach(['0.6'=>'জায়গা: কম','1'=>'জায়গা: মাঝারি','1.5'=>'জায়গা: বেশি','2'=>'জায়গা: অনেক বেশি'] as $k=>$v)echo '<option value="'.h($qs(['sp'=>$k])).'"'.((string)$sp===(string)(float)$k?' selected':'').'>'.$v.'</option>'?></select><?php endif?>
<?php if(!$ans):?><a href="<?=h($qs(['st'=>$bs?'':'board']))?>"<?=$bs?' style="font-weight:700"':''?>>📰 বোর্ড স্টাইল<?=$bs?' ✓':''?></a><?php if($bs):?><input placeholder="বিষয় কোড" value="<?=h($code)?>" size="8" maxlength="6" data-u="<?=h($qs([]))?>" onchange="location=this.dataset.u.replace(/code=[^&]*$/,'code='+encodeURIComponent(this.value))" style="padding:4px 8px;border-radius:4px;border:0"><?php endif?><?php endif?>
<span style="flex:1"></span><button class="pr" onclick="print()">🖨 প্রিন্ট</button><button class="pr" onclick="alert('খোলা ডায়ালগে ‘Destination/গন্তব্য’ থেকে ‘Save as PDF’ বাছুন।');print()">⬇ PDF ডাউনলোড</button></div>
<div class="sheet">
<?php if($bs):$cd=preg_split('//u',$code?:'',-1,PREG_SPLIT_NO_EMPTY);?>
<div class="bt"><span class="nm"><?=h($name)?></span><?php if($cd):?><span class="cd">বিষয় কোড: <i><?php foreach($cd as $c)echo '<b>'.h($c).'</b>'?></i></span><?php endif?></div>
<div class="bm"><span><?php if($s['minutes']||$s['duration'])echo 'সময়-'.h(bn($s['duration']?:$s['minutes'].' মিনিট'))?></span><span class="sj"><?=h($s['sn'])?><?=$s['cn']?' — '.h($s['cn']):''?></span><span>পূর্ণমান-<?=bn(fmt($full))?></span></div>
<div class="bn"><?=$ins?h(implode(' ',$ins)):'[বিশেষ দ্রষ্টব্য: সরবরাহকৃত বহুনির্বাচনি অভীক্ষার উত্তরপত্রে প্রশ্নের ক্রমিক নম্বরের বিপরীতে প্রদত্ত বর্ণসংবলিত বৃত্তসমূহ হতে সঠিক/সর্বোৎকৃষ্ট উত্তরের বৃত্তটি বল পয়েন্ট কলম দ্বারা সম্পূর্ণ ভরাট কর। প্রতিটি প্রশ্নের মান ১। প্রশ্নপত্রে কোনো প্রকার দাগ/চিহ্ন দেয়া যাবে না।]'?></div>
<?php else:?><div class="hd"><?php if(setting('inst_logo'))echo '<img src="'.h(setting('inst_logo')).'" alt="">'?><h1><?=h(setting('inst_name','সবার সেরা শিক্ষা'))?></h1><?php if(setting('inst_addr'))echo '<div class="ad">'.h(setting('inst_addr')).'</div>'?><h2><?=h($name)?><?=$ans?' — উত্তরমালা':''?></h2></div>
<div class="info"><span>শ্রেণি: <b><?=h($s['cn'])?></b></span><span>বিষয়: <b><?=h($s['sn'])?></b></span><?php if($date)echo '<span>তারিখ: <b>'.$date.'</b></span>'?><?php if($s['duration'])echo '<span>সময়: <b>'.h(bn($s['duration'])).'</b></span>'?><span>পূর্ণমান: <b><?=bn(fmt($full))?></b></span></div>
<?php endif?><?php if(!$ans):?><?php if(!$bs):?><div class="stu"><span>শিক্ষার্থীর নাম:&nbsp;</span><span>রোল:&nbsp;</span><span>শাখা:&nbsp;</span></div><?php endif?>
<?php if($ins&&!$bs){echo '<div class="ins"><b>নির্দেশনা:</b><ol>';foreach($ins as $i)echo '<li>'.h($i).'</li>';echo '</ol></div>';}?>
<div class="body2<?=$bs?' bd':''?>"><?php $n=0;foreach($secs as $ty=>$title){if(empty($grp[$ty]))continue;$g=$grp[$ty];$st=array_sum(array_column($g,'sm'));$uni=count(array_unique(array_map(fn($r)=>(string)$r['sm'],$g)))===1;
 if(!$bs)echo '<div class="sec"><span>'.$title.' <small style="font-weight:400">'.($uni?'(প্রতিটি '.bn(fmt($g[0]['sm'])).' নম্বর)':'').'</small></span><span>মোট '.bn(fmt($st)).' নম্বর</span></div>';
 foreach($g as $r){$n++;echo '<div class="q"><div class="qh"><span class="no">'.bn($n).'।</span><span class="tx">'.nl2br(h($r['body'])).($ty==='tf'?' <i>(সত্য / মিথ্যা)</i>':'').'</span><span class="mk">['.bn(fmt($r['sm'])).']</span></div>';
  if($ty==='mcq'){echo '<div class="opts'.($bs?' ov':'').'">';foreach(opts($r['id'],$r['oo']) as $i=>$x)echo '<div>'.($bs?'<span class="ci">'.lbl($i).'</span> ':lbl($i).') ').h($x['txt']).'</div>';echo '</div>';}
  elseif($ty==='short')echo '<div class="sp" style="height:'.round(16*$sp).'mm"></div>';
  elseif($ty==='creative')echo '<div class="sp" style="height:'.round(40*$sp).'mm"></div>';
  elseif($ty==='fill')echo '<div class="sp" style="height:'.round(4*$sp).'mm"></div>';
  echo '</div>';}}
 if(!$rows)echo '<p>এই সেটে কোনো প্রশ্ন নেই।</p>';?></div>
<?php else: // উত্তরমালা
 $n=0;$key=[];$other=[];foreach($secs as $ty=>$title){foreach($grp[$ty]??[] as $r){$n++;
  if(in_array($ty,['mcq','tf'])){$idx=0;foreach(opts($r['id'],$r['oo']) as $i=>$x)if($x['is_correct'])$idx=$i;$key[]=[$n,$r,lbl($idx).($ty==='tf'?') '.$r['answer']:')')];}else $other[]=[$n,$r];}}
 if($key){echo '<div class="sec"><span>MCQ / সত্য-মিথ্যা উত্তর</span></div><div class="key">';foreach($key as $k)echo '<div><b>'.bn($k[0]).'.</b> '.h($k[2]).'</div>';echo '</div>';
  if($exp)foreach($key as $k)if(trim($k[1]['explain']))echo '<div class="q" style="margin-top:6px"><b>'.bn($k[0]).'।</b> '.nl2br(h($k[1]['explain'])).'</div>';}
 if($other){echo '<div class="sec"><span>অন্যান্য প্রশ্নের আদর্শ উত্তর</span></div>';foreach($other as $k){echo '<div class="q"><div class="qh"><span class="no">'.bn($k[0]).'।</span><span class="tx">'.nl2br(h($k[1]['body'])).'<div class="ex"><b>উত্তর:</b> '.nl2br(h($k[1]['answer'])).($exp&&trim($k[1]['explain'])?'<br>'.nl2br(h($k[1]['explain'])):'').'</div></span></div></div>';}}
 if(!$rows)echo '<p>এই সেটে কোনো প্রশ্ন নেই।</p>';
endif?></div></body></html>
