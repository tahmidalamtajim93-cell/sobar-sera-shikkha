<?php
need(['admin','teacher']);$r=null;
if($p==='qedit'){$r=q("select * from questions where id=?",[(int)($_GET['id']??0)])->fetch();if(!$r||!canq($r)){flash('প্রশ্ন পাওয়া যায়নি বা অনুমতি নেই','danger');go('search');}}
echo '<div class="container py-3">';qform($r);echo '</div>';
