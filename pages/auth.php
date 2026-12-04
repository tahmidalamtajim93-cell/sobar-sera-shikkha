<?php
if($p==='passwd'){need(['admin','teacher','student']);?>
<div class="container py-4"><div class="row justify-content-center"><div class="col-md-5"><div class="card p-4"><h4>পাসওয়ার্ড পরিবর্তন</h4><form method="post" action="?"><?=ci('passwd')?>
<input name="old" type="password" class="form-control mb-2" placeholder="বর্তমান পাসওয়ার্ড" required><input name="new" type="password" minlength="8" class="form-control mb-2" placeholder="নতুন পাসওয়ার্ড (৮+ অক্ষর)" required><input name="new2" type="password" class="form-control mb-3" placeholder="নতুন পাসওয়ার্ড আবার" required><button class="btn btn-success w-100">পরিবর্তন করুন</button></form></div></div></div></div>
<?php return;}?>
<div class="container py-4"><div class="row justify-content-center"><div class="col-md-5"><div class="card p-4"><h4><?=$p==='login'?'লগইন':'নিবন্ধন'?></h4><?php if($err)echo '<div class="alert alert-danger">'.h($err).'</div>'?>
<form method="post" action="?p=<?=$p?>"><?=ci($p)?>
<?php if($p==='register'):?><input name="name" class="form-control mb-2" placeholder="নাম" required><select name="role" class="form-select mb-2"><option value="student">শিক্ষার্থী</option><option value="teacher">শিক্ষক (অ্যাডমিন অনুমোদন লাগবে)</option></select><?php endif?>
<input name="email" type="email" class="form-control mb-2" placeholder="ইমেইল" required><input name="pass" type="password" class="form-control mb-3" placeholder="পাসওয়ার্ড<?=$p==='register'?' (৮+ অক্ষর)':''?>" required><button class="btn btn-success w-100"><?=$p==='login'?'লগইন':'নিবন্ধন করুন'?></button></form>
<div class="mt-3 small"><?=$p==='login'?'অ্যাকাউন্ট নেই? <a href="?p=register">নিবন্ধন করুন</a>':'আগেই নিবন্ধিত? <a href="?p=login">লগইন করুন</a>'?></div></div></div></div></div>
