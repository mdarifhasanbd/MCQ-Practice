/* ============================================================
 *  data/index.js  —  টাইটেল / কালেকশন / সাবসেকশনের তালিকা
 *  আগের সব কালেকশন অক্ষত রেখে BanglaBaz - জব ব্যাচ ও English Literature যোগ করা হয়েছে।
 * ============================================================ */

window.PB = window.PB || {};

PB.files = [
  "banglabaz.js",
  "bcs.js",
  "english-literature.js",
  "exam-batch-01.js",
  "exam-batch-b51-00.js",
  "exam-batch-b51-02.js",
  "exam-batch-b51-03.js",
  "exam-batch-b51-04.js",
  "exam-batch-b51-05.js",
  "exam-batch-b51-06.js",
  "exam-batch-b51-07.js",
  "exam-batch-b51-08.js",
  "exam-batch-b51-09.js",
  "exam-batch-b51-10.js",
  "exam-batch-b51-11.js",
  "exam-batch-b51-12.js",
  "exam-batch-b51-14.js",
  "exam-batch-b52-00-bangla.js",
  "exam-batch-b52-01.js",
  "exam-batch-b52-01b.js",
  "exam-batch-b52-02.js",
  "exam-batch-b52-03.js",
  "exam-batch-b52-04.js",
  "exam-batch-b52-05.js",
  "exam-batch-b52-07.js",
  "exam-batch-b52-08.js",
  "friends-01.js",
  "friends.js",
  "grade-11-20.js",
  "shakil-sir.js",
  "tutor-academy-01.js",
  "tutor-academy-02.js",
  "tutor-academy-03.js",
  "tutor-academy-04.js",
  "tutor-academy-05.js",
  "tutor-academy-06.js",
  "tutor-academy-07.js",
  "tutor-academy-08.js",
  "tutor-academy-09.js",
  "tutor-academy-10.js",
  "tutor-academy-11.js",
  "tutor-academy-12.js",
  "tutor-academy-13.js",
  "tutor-academy-14.js",
  "tutor-academy-15.js",
  "tutor-academy-16.js",
  "tutor-academy-17.js",
  "tutor-academy-18.js",
  "tutor-academy-19.js",
  "tutor-academy-20.js",
  "tutor-academy-21.js",
  "tutor-academy-22.js",
  "tutor-academy-23.js",
  "tutor-academy-24.js",
  "tutor-academy-25.js",
  "tutor-academy-26.js",
  "tutor-academy-27.js",
  "tutor-academy-28.js",
  "tutor-academy-29.js",
  "tutor-academy-30.js",
  "tutor-academy-31.js",
  "tutor-academy-32.js",
  "tutor-academy-33.js",
  "tutor-academy-34.js",
  "tutor-academy.js"
];

PB.site = {
  brand: "REZA'S JOB CARE",
  title: "প্রশ্নভান্ডার",
  tagline: "কালেকশন খুলুন → সেট বেছে নিন → পরীক্ষা দিন, সাথে সাথে স্কোর দেখুন।"
};

PB.collections = [
  { id: "tutor-academy", icon: "🏫", title: "টিউটর একাডেমি", desc: "টিউটর একাডেমির পরীক্ষা ও মডেল টেস্ট",
    subs: [
      { id: "daily-exam", title: "ডেইলি এক্সাম" },
      { id: "periodic-revision", title: "পিরিয়ডিক রিভিশন" },
      { id: "model-test", title: "মডেল টেস্ট" },
    ] },
  { id: "shakil-sir", icon: "👨‍🏫", title: "শাকিল স্যারের প্রশ্ন", desc: "স্যারের মডেল টেস্ট ও প্রশ্নব্যাংক",
    subs: [
      { id: "youth-officer", title: "যুব উন্নয়ন কর্মকর্তা" },
      { id: "model-test", title: "মডেল টেস্ট" },
      { id: "daily-exam", title: "দৈনিক পরীক্ষা" },
    ] },
  { id: "friends", icon: "🤝", title: "বন্ধুদের প্রশ্ন", desc: "বন্ধুদের শেয়ার করা প্রশ্ন",
    subs: [
      { id: "group-study", title: "গ্রুপ স্টাডি" },
      { id: "shared", title: "শেয়ার করা সেট" },
    ] },
  { id: "bcs", icon: "🏛️", title: "বিসিএস কনফিডেন্স", desc: "বিসিএস প্রিলি ও মডেল টেস্ট",
    subs: [
      { id: "prelim", title: "প্রিলিমিনারি (বিগত বছর)" },
      { id: "model", title: "বিসিএস মডেল টেস্ট" },
      { id: "subject", title: "বিষয়ভিত্তিক" },
    ] },
  { id: "admission", icon: "📚", title: "এক্সাম ব্যাচ (লাইব্রেরি)", desc: "লাইব্রেরি এক্সাম ব্যাচ",
    subs: [
      { id: "batch-51", title: "৫১তম প্রিলি. ও কম্বাইন্ড ব্যাচ" },
      { id: "batch-52", title: "৫২তম প্রিলি. ও কম্বাইন্ড ব্যাচ" },
      { id: "college", title: "অন্যান্য পরীক্ষা" },
    ] },
  { id: "banglabaz", icon: "⚡", title: "BanglaBaz - জব ব্যাচ", desc: "৩৫টি বিষয়ভিত্তিক ও পূর্ণাঙ্গ জব প্রস্তুতি টেস্ট (নেগেটিভ ০.২৫)",
    subs: [
      { id: "job-batch", title: "বিষয়ভিত্তিক ও পূর্ণাঙ্গ জব টেস্ট (০১–৩৫)" },
    ] },
  { id: "english-literature", icon: "📖", title: "English Literature", desc: "৬টি সেটে ৭৫৫টি প্রশ্ন — অর্থ, ব্যাখ্যা ও শর্টকাট ট্রিকসহ",
    subs: [
      { id: "mcq-sets", title: "MCQ ও ব্যাখ্যা (সেট ১–৫)" },
      { id: "shakespeare-special", title: "Shakespeare & Elizabethan (সেট ৬)" },
    ] },
  { id: "grade-11-20", icon: "📋", title: "১১-২০ গ্রেড প্রস্তুতি", desc: "১১ থেকে ২০ গ্রেডের নিয়োগ পরীক্ষার প্রস্তুতি",
    subs: [
      { id: "previous", title: "বিগত বছরের প্রশ্ন" },
      { id: "model", title: "মডেল টেস্ট" },
    ] },
];
