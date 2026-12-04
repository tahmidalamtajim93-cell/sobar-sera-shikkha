<?php
// ডাটাবেস স্কিমা + পুরোনো ডাটাবেস মাইগ্রেশন (বিদ্যমান ডেটা অক্ষত থাকে)
function addcol($t,$c,$d){global $db;foreach($db->query("pragma table_info($t)") as $r)if($r['name']===$c)return;$db->exec("alter table $t add column $c $d");}
function migrate(){global $db;
$db->exec("
create table if not exists users(id integer primary key,name text,email text unique,pass text,role text default 'student',created text default current_timestamp);
create table if not exists classes(id integer primary key,name text);
create table if not exists subjects(id integer primary key,class_id int,name text);
create table if not exists chapters(id integer primary key,subject_id int,name text);
create table if not exists questions(id integer primary key,type text,body text,answer text,explain text,class_id int,subject_id int,chapter_id int,board text,year int,level text default 'medium',status text default 'approved',author int,created text default current_timestamp);
create table if not exists question_options(id integer primary key,question_id int,label text,txt text,is_correct int default 0);
create table if not exists exams(id integer primary key,title text,subject_id int,qcount int,minutes int,neg real default 0,created text default current_timestamp);
create table if not exists attempts(id integer primary key,exam_id int,user_id int,qids text,answers text,score real,correct int,wrong int,started int,done int default 0,created text default current_timestamp);
create table if not exists bookmarks(user_id int,question_id int,primary key(user_id,question_id));
create table if not exists notices(id integer primary key,title text,body text,created text default current_timestamp);
create table if not exists settings(k text primary key,v text);
create table if not exists exam_sets(id integer primary key,title text,kind text default 'প্রশ্নপত্র',exam_name text,class_id int,subject_id int,exam_date text,duration text,minutes int default 20,neg real default 0,full_marks real,instructions text,orient text default 'portrait',online int default 0,created_by int,created text default current_timestamp);
create table if not exists set_questions(set_id int,question_id int,marks real default 1,pos int default 0,opt_order text,primary key(set_id,question_id));
create table if not exists logins(email text,ts int);
create index if not exists i_q_sub on questions(subject_id,chapter_id,status);
create index if not exists i_sq on set_questions(set_id,pos);");
addcol('users','active','int default 1');
addcol('users','plan',"text default 'free'");
addcol('users','plan_until','text');
addcol('questions','marks','real default 1');
addcol('exams','set_id','int');
addcol('exams','active','int default 1');
addcol('attempts','total','real');
}
function seed(){global $db;
 q("insert into users(name,email,pass,role)values('Admin','admin@sabar.local',?, 'admin')",[password_hash(DEFAULT_PASS,PASSWORD_DEFAULT)]);
 foreach(['ষষ্ঠ শ্রেণি','সপ্তম শ্রেণি','অষ্টম শ্রেণি','নবম-দশম (SSC)','একাদশ-দ্বাদশ (HSC)','ভর্তি প্রস্তুতি'] as $c)q("insert into classes(name)values(?)",[$c]);
 foreach([[4,'সাধারণ গণিত'],[4,'পদার্থবিজ্ঞান'],[5,'রসায়ন'],[6,'সাধারণ জ্ঞান']] as $s)q("insert into subjects(class_id,name)values(?,?)",$s);
 foreach([[1,'বীজগণিত'],[1,'জ্যামিতি'],[2,'গতি'],[3,'পর্যায় সারণি'],[4,'বাংলাদেশ']] as $c)q("insert into chapters(subject_id,name)values(?,?)",$c);
 $seed=[['mcq','সূর্যের নিকটতম গ্রহ কোনটি?',['বুধ','শুক্র','পৃথিবী','মঙ্গল'],0,'বুধ সূর্যের সবচেয়ে কাছের গ্রহ।',4,2,3,'ঢাকা বোর্ড',2022],
 ['mcq','পানির রাসায়নিক সংকেত কী?',['CO2','H2O','O2','NaCl'],1,'দুটি হাইড্রোজেন ও একটি অক্সিজেন পরমাণু মিলে H2O।',3,2,4,'রাজশাহী বোর্ড',2021],
 ['mcq','(a+b)² = ?',['a²+b²','a²-2ab+b²','a²+2ab+b²','2a+2b'],2,'দ্বিপদী সূত্র অনুযায়ী (a+b)²=a²+2ab+b²।',1,1,1,'কুমিল্লা বোর্ড',2020],
 ['mcq','বাংলাদেশের জাতীয় ফুল কোনটি?',['গোলাপ','শাপলা','রজনীগন্ধা','কৃষ্ণচূড়া'],1,'শাপলা বাংলাদেশের জাতীয় ফুল।',6,4,5,'',null],
 ['mcq','বলের একক কী?',['জুল','ওয়াট','নিউটন','পাস্কাল'],2,'বলের SI একক নিউটন (N)।',4,2,3,'যশোর বোর্ড',2019],
 ['tf','১৯৭১ সালে বাংলাদেশ স্বাধীন হয়।',['সত্য','মিথ্যা'],0,'১৬ ডিসেম্বর ১৯৭১ বিজয় দিবস।',6,4,5,'',null]];
 foreach($seed as $s){q("insert into questions(type,body,answer,explain,class_id,subject_id,chapter_id,board,year,author,marks)values(?,?,?,?,?,?,?,?,?,1,1)",[$s[0],$s[1],$s[2][$s[3]],$s[4],$s[5],$s[6],$s[7],$s[8],$s[9]]);$id=$db->lastInsertId();
  foreach($s[2] as $i=>$o)q("insert into question_options(question_id,label,txt,is_correct)values(?,?,?,?)",[$id,lbl($i),$o,$i==$s[3]?1:0]);}
 q("insert into exams(title,subject_id,qcount,minutes,neg)values('মডেল টেস্ট ১ — সাধারণ',2,5,10,0.25)");
 q("insert into notices(title,body)values('স্বাগতম','সবার সেরা শিক্ষায় আপনাকে স্বাগতম। নিবন্ধন করে পরীক্ষা শুরু করুন।')");
 setset('inst_name','সবার সেরা শিক্ষা');
 setset('instr',"সবগুলো প্রশ্নের উত্তর দাও।\nপ্রশ্নের ডান পাশের সংখ্যা পূর্ণমান নির্দেশ করে।\nMCQ-এর উত্তর প্রশ্নের নিচে নির্দিষ্ট স্থানে লেখো।");
}
