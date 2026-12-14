/* 印尼語詞綴變化與詞族系統（對標日語站 verbs.js）
 * 掌握 kata dasar（詞根）＋ meN- / ber- / di- / ter- / peN- / -an / ke-...-an / -kan / -i，
 * 就能用 1 個詞根瞬間認出 5–8 個派生單字（包含醫用印尼語高頻詞彙）！
 */
(function (g) {
  "use strict";

  const FAMILIES = [
    {
      root: "baca", zh: "讀、閱讀", cat: "meN", rule: "詞根首音為 b → 前綴 meN- 變為 mem-（b 不脫落）",
      forms: [
        { af: "meN-", tag: "主動動詞", f: "membaca", m: "閱讀", ex: "Saya suka membaca buku.", zh: "我喜歡看書。" },
        { af: "di-", tag: "被動動詞", f: "dibaca", m: "被閱讀", ex: "Resep ini harus dibaca dulu.", zh: "這張處方必須先看清楚。" },
        { af: "peN-", tag: "人／動作執行者", f: "pembaca", m: "讀者", ex: "Banyak pembaca suka buku ini.", zh: "很多讀者喜歡這本書。" },
        { af: "-an", tag: "受事名詞", f: "bacaan", m: "讀物", ex: "Ini bahan bacaan yang bagus.", zh: "這是很好的閱讀材料。" }
      ]
    },
    {
      root: "tulis", zh: "寫", cat: "ktsp", rule: "K-T-S-P 脫落規則：首音為 t → men- 且 t 脫落（menulis，非 *mentulis！）",
      forms: [
        { af: "meN-", tag: "主動（t 脫落）", f: "menulis", m: "寫、書寫", ex: "Dokter menulis resep obat.", zh: "醫師正在開處方。" },
        { af: "di-", tag: "被動動詞", f: "ditulis", m: "被寫下", ex: "Nama pasien sudah ditulis.", zh: "病人的名字已經寫好了。" },
        { af: "peN-", tag: "人（t 脫落）", f: "penulis", m: "作者、作家", ex: "Dia penulis terkenal dari Indonesia.", zh: "他是來自印尼的知名作家。" },
        { af: "-an", tag: "結果名詞", f: "tulisan", m: "字跡、文章", ex: "Tulisan dokter agak sulit dibaca.", zh: "醫師的字跡有點難讀。" }
      ]
    },
    {
      root: "bantu", zh: "幫忙", cat: "di", rule: "首音 b → mem-（主動 membantu）；服務業最常用被動 dibantu（Bisa dibantu?）",
      forms: [
        { af: "meN-", tag: "主動動詞", f: "membantu", m: "幫忙、協助", ex: "Perawat membantu pasien berjalan.", zh: "護理師協助病人走路。" },
        { af: "di-", tag: "被動（接客高頻）", f: "dibantu", m: "被幫忙", ex: "Permisi, ada yang bisa dibantu?", zh: "不好意思，有什麼可以幫您的嗎？" },
        { af: "-an", tag: "名詞", f: "bantuan", m: "協助、援助", ex: "Terima kasih atas bantuan Anda.", zh: "謝謝您的幫忙。" },
        { af: "peN-", tag: "人／幫手", f: "pembantu", m: "助手、幫傭", ex: "Dia bekerja sebagai pembantu rumah tangga.", zh: "她擔任家務幫手。" }
      ]
    },
    {
      root: "makan", zh: "吃", cat: "an", rule: "首音 m 不變（memakan）；加後綴 -an 變成最高頻名詞 makanan（食物）",
      forms: [
        { af: "原形", tag: "日常口語動詞", f: "makan", m: "吃", ex: "Saya makan sayur saja.", zh: "我只吃蔬菜。" },
        { af: "-an", tag: "名詞化", f: "makanan", m: "食物", ex: "Makanan ini tidak segar.", zh: "這食物不新鮮。" },
        { af: "di-", tag: "被動", f: "dimakan", m: "被吃掉", ex: "Nasi goreng ini enak dimakan panas.", zh: "這道炒飯趁熱吃很好吃。" },
        { af: "複合", tag: "場所名詞", f: "rumah makan", m: "餐廳", ex: "Rumah makan ada di sebelah kiri.", zh: "餐廳在左邊。" }
      ]
    },
    {
      root: "minum", zh: "喝", cat: "an", rule: "印尼語「吃藥」固定說 minum obat！加 -an 成為 minuman（飲料）",
      forms: [
        { af: "原形", tag: "日常動詞", f: "minum", m: "喝；服（藥）", ex: "Minum obat ini sesudah makan.", zh: "飯後吃這個藥。" },
        { af: "-an", tag: "名詞化", f: "minuman", m: "飲料", ex: "Mau pesan minuman apa?", zh: "想點什麼飲料？" },
        { af: "di-", tag: "被動（醫囑高頻）", f: "diminum", m: "被服用", ex: "Obat ini diminum sehari tiga kali.", zh: "這藥一天服用三次。" }
      ]
    },
    {
      root: "kerja", zh: "工作", cat: "ber", rule: "特例變形：ber- ＋ kerja → bekerja（r 脫落！）；pe- ＋ kerja ＋ -an → pekerjaan（工作名詞）",
      forms: [
        { af: "ber-", tag: "不及物（特例）", f: "bekerja", m: "工作、上班", ex: "Saya datang ke Indonesia untuk bekerja.", zh: "我來印尼是為了工作。" },
        { af: "pe-...-an", tag: "名詞", f: "pekerjaan", m: "職業、工作", ex: "Apa pekerjaanmu?", zh: "你的工作是什麼？" },
        { af: "pe-", tag: "執行者", f: "pekerja", m: "勞工、員工", ex: "Banyak pekerja Indonesia di Taiwan.", zh: "台灣有很多印尼移工／員工。" },
        { af: "meN-...-kan", tag: "及物動作", f: "mengerjakan", m: "做（作業／任務）", ex: "Saya sedang mengerjakan tugas.", zh: "我正在做作業。" }
      ]
    },
    {
      root: "ajar", zh: "教", cat: "ber", rule: "必背三大不規則特例之一：ber- ＋ ajar → belajar（學習，r 變 l！）",
      forms: [
        { af: "ber-", tag: "特例（r→l）", f: "belajar", m: "學習", ex: "Kenapa kamu belajar bahasa Indonesia?", zh: "你為什麼學印尼語？" },
        { af: "meN-", tag: "主動（教人）", f: "mengajar", m: "教書、教授", ex: "Ibu guru mengajar bahasa Indonesia.", zh: "女老師教印尼語。" },
        { af: "pe-...-an", tag: "名詞", f: "pelajaran", m: "課程、科目", ex: "Pelajaran hari ini sangat menarik.", zh: "今天的課程非常有趣。" },
        { af: "pe-", tag: "人", f: "pelajar", m: "學生", ex: "Yogyakarta disebut Kota Pelajar.", zh: "日惹被稱為學生之城。" }
      ]
    },
    {
      root: "sehat", zh: "健康的", cat: "kean", rule: "醫用核心環綴 ke-...-an：將形容詞 sehat 轉為抽象名詞 kesehatan（健康／衛生）",
      forms: [
        { af: "原形", tag: "形容詞", f: "sehat", m: "健康的", ex: "Semoga Anda selalu sehat.", zh: "祝您永遠健康。" },
        { af: "ke-...-an", tag: "抽象名詞", f: "kesehatan", m: "健康、衛生", ex: "Saya kuliah di jurusan kesehatan masyarakat.", zh: "我讀公共衛生系。" },
        { af: "meN-...-kan", tag: "使役動詞", f: "menyehatkan", m: "有益健康的", ex: "Olahraga sangat menyehatkan badan.", zh: "運動對身體非常有益。" }
      ]
    },
    {
      root: "dokter", zh: "醫生", cat: "kean", rule: "科系／領域構詞：ke- ＋ dokter ＋ -an → kedokteran（醫學）",
      forms: [
        { af: "原形", tag: "職業名詞", f: "dokter", m: "醫生", ex: "Saya mau periksa ke dokter.", zh: "我想去看醫生。" },
        { af: "ke-...-an", tag: "學科名詞", f: "kedokteran", m: "醫學（系）", ex: "Dia mahasiswa fakultas kedokteran.", zh: "他是醫學院的學生。" },
        { af: "複合", tag: "專業領域", f: "kedokteran gigi", m: "牙醫學", ex: "Kakak saya kuliah kedokteran gigi.", zh: "我哥／姊讀牙醫系。" }
      ]
    },
    {
      root: "rawat", zh: "照顧、護理", cat: "kean", rule: "醫用必備詞族：rawat → perawat（護理師）→ keperawatan（護理學）→ rawat inap（住院）",
      forms: [
        { af: "pe-", tag: "職業名詞", f: "perawat", m: "護理師", ex: "Perawat memeriksa suhu badan pasien.", zh: "護理師幫病人量體溫。" },
        { af: "ke-...-an", tag: "學科名詞", f: "keperawatan", m: "護理（學）", ex: "Dia mengambil jurusan keperawatan.", zh: "她主修護理學。" },
        { af: "meN-", tag: "主動動詞", f: "merawat", m: "照護、治療", ex: "Dokter merawat pasien di rumah sakit.", zh: "醫師在醫院照護病人。" },
        { af: "di-", tag: "被動動詞", f: "dirawat", m: "住院接受治療", ex: "Pasien dirawat selama tiga hari.", zh: "病人住院治療了三天。" }
      ]
    },
    {
      root: "periksa", zh: "檢查、看診", cat: "ktsp", rule: "K-T-S-P 脫落規則：首音 p → mem- 且 p 脫落（memeriksa，非 *memperiksa！）",
      forms: [
        { af: "原形", tag: "口語動詞", f: "periksa", m: "檢查、看診", ex: "Saya mau periksa ke klinik.", zh: "我想去診所看診。" },
        { af: "meN-", tag: "正式主動（p 脫落）", f: "memeriksa", m: "檢查、診察", ex: "Dokter memeriksa tekanan darah pasien.", zh: "醫師檢查病人的血壓。" },
        { af: "di-", tag: "被動", f: "diperiksa", m: "接受檢查", ex: "Pasien sedang diperiksa oleh dokter.", zh: "病人正在接受醫師檢查。" },
        { af: "peN-...-an", tag: "名詞（p 脫落）", f: "pemeriksaan", m: "健康檢查、檢驗", ex: "Hasil pemeriksaan darah sudah keluar.", zh: "驗血結果已經出來了。" }
      ]
    },
    {
      root: "kunjung", zh: "造訪、拜訪", cat: "ktsp", rule: "K-T-S-P 脫落＋對象後綴 -i：首音 k 脫落成 meng- ＋ -i → mengunjungi（拜訪某人／某地）",
      forms: [
        { af: "meN-...-i", tag: "主動對象（k 脫落）", f: "mengunjungi", m: "拜訪、參觀", ex: "Saya datang ke Indonesia untuk mengunjungi saudara.", zh: "我來印尼是為了拜訪親戚。" },
        { af: "di-...-i", tag: "被動", f: "dikunjungi", m: "被造訪", ex: "Borobudur sering dikunjungi wisatawan.", zh: "婆羅浮屠常有遊客造訪。" },
        { af: "ber-", tag: "不及物（＋ke）", f: "berkunjung", m: "前去拜訪", ex: "Kami berkunjung ke rumah nenek.", zh: "我們去奶奶家拜訪。" },
        { af: "peN-", tag: "人（k 脫落）", f: "pengunjung", m: "訪客、遊客", ex: "Pengunjung rumah sakit harus memakai masker.", zh: "醫院訪客必須戴口罩。" }
      ]
    },
    {
      root: "obat", zh: "藥、藥物", cat: "kani", rule: "名詞加 meN-...-i 變成及物動詞 mengobati（治療）；peN-...-an 成 pengobatan（療程／治療）",
      forms: [
        { af: "原形", tag: "名詞", f: "obat", m: "藥", ex: "Jangan lupa minum obat.", zh: "別忘了吃藥。" },
        { af: "meN-...-i", tag: "對象動詞", f: "mengobati", m: "治療（人／病）", ex: "Dokter mengobati luka pasien.", zh: "醫師治療病人的傷口。" },
        { af: "ber-", tag: "不及物（就醫）", f: "berobat", m: "看病、就醫", ex: "Saya mau pergi berobat ke rumah sakit.", zh: "我要去醫院看病。" },
        { af: "peN-...-an", tag: "名詞", f: "pengobatan", m: "醫療、療程", ex: "Pengobatan ini butuh dua minggu.", zh: "這個療程需要兩週。" }
      ]
    },
    {
      root: "bersih", zh: "乾淨的", cat: "kani", rule: "形容詞加 meN-/di-...-kan 構成使役動詞「把…弄乾淨（清潔）」",
      forms: [
        { af: "原形", tag: "形容詞", f: "bersih", m: "乾淨的", ex: "Kamar hotel ini sangat bersih.", zh: "這間飯店房間非常乾淨。" },
        { af: "meN-...-kan", tag: "使役主動", f: "membersihkan", m: "清潔、清理", ex: "Perawat membersihkan luka pasien.", zh: "護理師清潔病人的傷口。" },
        { af: "di-...-kan", tag: "使役被動", f: "dibersihkan", m: "被清潔", ex: "Luka ini harus dibersihkan dulu.", zh: "這個傷口必須先清潔。" },
        { af: "ke-...-an", tag: "抽象名詞", f: "kebersihan", m: "清潔、衛生", ex: "Kita harus menjaga kebersihan.", zh: "我們必須維護衛生。" }
      ]
    },
    {
      root: "bayar", zh: "付錢", cat: "meN", rule: "首音 b → mem-（membayar）；名詞 pembayaran（付款／結帳）",
      forms: [
        { af: "原形", tag: "口語動詞", f: "bayar", m: "付錢", ex: "Harus bayar di mana?", zh: "應該在哪裡付錢？" },
        { af: "meN-", tag: "正式主動", f: "membayar", m: "支付", ex: "Saya mau membayar pakai kartu kredit.", zh: "我想用信用卡支付。" },
        { af: "di-", tag: "被動", f: "dibayar", m: "被支付", ex: "Ongkosnya dibayar di kasir.", zh: "費用在收銀台支付。" },
        { af: "peN-...-an", tag: "名詞", f: "pembayaran", m: "付款方式／結帳", ex: "Pembayaran bisa dengan uang tunai.", zh: "可以用現金結帳。" }
      ]
    },
    {
      root: "pesan", zh: "點餐、預訂", cat: "ktsp", rule: "K-T-S-P 脫落規則：首音 p → mem- 且 p 脫落（memesan，非 *mempesan！）",
      forms: [
        { af: "原形", tag: "口語動詞", f: "pesan", m: "點（餐）、預訂", ex: "Saya pesan nasi goreng satu.", zh: "我點一份炒飯。" },
        { af: "meN-", tag: "正式主動（p 脫落）", f: "memesan", m: "預訂、點單", ex: "Kami sudah memesan kamar hotel.", zh: "我們已經訂了飯店房間。" },
        { af: "-an", tag: "名詞", f: "pesanan", m: "訂單、點的餐點", ex: "Pesanan Anda segera datang.", zh: "您點的餐點馬上就來。" }
      ]
    },
    {
      root: "beli", zh: "買", cat: "meN", rule: "首音 b → mem-（membeli）；pembeli（買家／顧客）",
      forms: [
        { af: "原形", tag: "口語動詞", f: "beli", m: "買", ex: "Kalau beli dua, berapa?", zh: "如果買兩個多少錢？" },
        { af: "meN-", tag: "正式主動", f: "membeli", m: "購買", ex: "Saya ingin membeli batik di Yogyakarta.", zh: "我想在日惹買蠟染布。" },
        { af: "peN-", tag: "執行者", f: "pembeli", m: "買家、顧客", ex: "Banyak pembeli di pasar malam.", zh: "夜市裡有很多顧客。" },
        { af: "di-", tag: "被動", f: "dibeli", m: "被買下", ex: "Obat ini bisa dibeli di apotek.", zh: "這藥可以在藥局買到。" }
      ]
    },
    {
      root: "jalan", zh: "走、路", cat: "ber", rule: "berjalan（行走）、jalan-jalan（逛街旅遊）、perjalanan（旅程）",
      forms: [
        { af: "原形", tag: "名詞／口語動詞", f: "jalan", m: "路；走", ex: "Jalan lurus sampai perempatan.", zh: "直走到十字路口。" },
        { af: "重疊", tag: "休閒動作", f: "jalan-jalan", m: "逛街、出去玩", ex: "Hobi saya jalan-jalan.", zh: "我的興趣是出去旅遊。" },
        { af: "ber-", tag: "正式動詞", f: "berjalan", m: "行走、進行", ex: "Operasi berjalan dengan lancar.", zh: "手術進行得很順利。" },
        { af: "per-...-an", tag: "名詞", f: "perjalanan", m: "旅程、旅途", ex: "Semoga perjalanan Anda menyenangkan.", zh: "祝您旅途愉快。" }
      ]
    },
    {
      root: "wisata", zh: "旅遊、觀光", cat: "ber", rule: "旅遊課本核心：berwisata（旅遊）、wisatawan（觀光客）、pariwisata（觀光業）",
      forms: [
        { af: "ber-", tag: "不及物動詞", f: "berwisata", m: "去旅遊", ex: "Saya datang ke Indonesia untuk berwisata.", zh: "我來印尼是為了旅遊。" },
        { af: "-wan", tag: "人物名詞", f: "wisatawan", m: "觀光客", ex: "Pulau Bali populer bagi wisatawan.", zh: "峇里島深受觀光客歡迎。" },
        { af: "複合", tag: "地點名詞", f: "tempat wisata", m: "觀光景點", ex: "Apa tempat wisata terkenal di Jakarta?", zh: "雅加達有哪些著名景點？" }
      ]
    },
    {
      root: "sakit", zh: "生病、痛", cat: "kean", rule: "醫用最高頻詞根：sakit（痛/病）→ penyakit（疾病）→ rumah sakit（醫院）",
      forms: [
        { af: "原形", tag: "形容詞", f: "sakit", m: "痛、生病", ex: "Apakah Anda sakit kepala?", zh: "您頭痛嗎？" },
        { af: "peN-", tag: "名詞（s 脫落）", f: "penyakit", m: "疾病", ex: "Dokter menjelaskan penyakit pasien.", zh: "醫師向病人解釋病情。" },
        { af: "複合", tag: "場所名詞", f: "rumah sakit", m: "醫院", ex: "Rumah sakit ada di seberang jalan.", zh: "醫院在路對面。" },
        { af: "ke-...-an", tag: "狀態", f: "kesakitan", m: "痛苦、疼痛難耐", ex: "Pasien tampak kesakitan.", zh: "病人看起來很痛苦。" }
      ]
    },
    {
      root: "luka", zh: "傷口", cat: "ter", rule: "前綴 ter- 表示非故意的結果狀態：terluka（受傷了）",
      forms: [
        { af: "原形", tag: "名詞", f: "luka", m: "傷口", ex: "Luka ini harus dibersihkan dulu.", zh: "這個傷口必須先清潔。" },
        { af: "ter-", tag: "非故意狀態", f: "terluka", m: "受傷的", ex: "Tangan saya terluka sedikit.", zh: "我的手受了一點小傷。" },
        { af: "meN-...-i", tag: "及物動詞", f: "melukai", m: "傷害", ex: "Jangan melukai diri sendiri.", zh: "不要傷害自己。" }
      ]
    },
    {
      root: "pakai", zh: "使用、穿戴、加配料", cat: "ktsp", rule: "K-T-S-P 脫落規則：首音 p → mem- 且 p 脫落（memakai，非 *mempakai！）",
      forms: [
        { af: "原形", tag: "口語動詞", f: "pakai", m: "用；加（配料）", ex: "Gak pakai sambal ya.", zh: "不要加辣椒醬喔。" },
        { af: "meN-", tag: "正式主動（p 脫落）", f: "memakai", m: "使用、穿戴", ex: "Pasien harus memakai masker.", zh: "病人必須戴口罩。" },
        { af: "-an", tag: "名詞", f: "pakaian", m: "衣物、服裝", ex: "Pakaian ini sangat nyaman.", zh: "這件衣服非常舒適。" }
      ]
    },
    {
      root: "tukar", zh: "交換、換錢", cat: "ktsp", rule: "K-T-S-P 脫落規則：首音 t → men- 且 t 脫落（menukar，非 *mentukar！）",
      forms: [
        { af: "原形", tag: "口語動詞", f: "tukar", m: "換", ex: "Saya mau tukar uang.", zh: "我要換錢。" },
        { af: "meN-", tag: "正式主動（t 脫落）", f: "menukar", m: "兌換、交換", ex: "Saya mau menukar dolar ke rupiah.", zh: "我想把美元換成印尼盾。" },
        { af: "peN-...-an", tag: "名詞（t 脫落）", f: "penukaran", m: "兌換（處）", ex: "Tempat penukaran uang di kota lebih baik.", zh: "市區的換匯處比較好。" }
      ]
    },
    {
      root: "harga", zh: "價格", cat: "nya", rule: "定指詞尾 -nya（harganya 這個價格）；動詞 menghargai（重視／珍惜）",
      forms: [
        { af: "原形", tag: "名詞", f: "harga", m: "價格", ex: "Berapa harga buku ini?", zh: "這本書多少錢？" },
        { af: "-nya", tag: "定指詞尾", f: "harganya", m: "這個價錢、它的價錢", ex: "Ini harganya berapa, Pak?", zh: "這多少錢，先生？" },
        { af: "meN-...-i", tag: "進階動詞", f: "menghargai", m: "尊重、珍惜", ex: "Kami menghargai budaya Indonesia.", zh: "我們尊重印尼文化。" }
      ]
    }
  ];

  // Build lookup map from any surface form or root to its family
  const INDEX = new Map();
  FAMILIES.forEach(fam => {
    INDEX.set(fam.root.toLowerCase(), fam);
    fam.forms.forEach(x => INDEX.set(x.f.toLowerCase(), fam));
  });

  function findFamily(word) {
    if (!word) return null;
    const clean = String(word).toLowerCase().replace(/[?!.,()…]/g, "").trim();
    if (INDEX.has(clean)) return INDEX.get(clean);
    for (const part of clean.split(/\s+/)) {
      if (INDEX.has(part)) return INDEX.get(part);
    }
    return null;
  }

  // Generate smart affix quiz questions with realistic Indonesian learner traps
  const QUIZ_BANK = [
    { cat: "ktsp", root: "tulis（寫）", target: "主動動詞 meN-", ans: "menulis", wrong: ["mentulis", "metulis", "mengtulis"], tip: "K-T-S-P 脫落規則：詞根首音為 t 時，men- ＋ tulis → t 脫落變成 menulis！" },
    { cat: "ktsp", root: "periksa（檢查）", target: "正式主動動詞 meN-", ans: "memeriksa", wrong: ["memperiksa", "meperiksa", "menperiksa"], tip: "K-T-S-P 脫落規則：詞根首音為 p 時，mem- ＋ periksa → p 脫落變成 memeriksa！" },
    { cat: "ktsp", root: "kunjung（拜訪）", target: "主動對象動詞 meN-...-i", ans: "mengunjungi", wrong: ["mengkunjungi", "mekunjungi", "menkunjungi"], tip: "K-T-S-P 脫落規則：詞根首音為 k 時，meng- ＋ kunjung ＋ -i → k 脫落變成 mengunjungi！" },
    { cat: "ktsp", root: "pesan（點餐／預訂）", target: "正式主動動詞 meN-", ans: "memesan", wrong: ["mempesan", "mepesan", "menpesan"], tip: "K-T-S-P 脫落規則：p 遇到 mem- 必須脫落 → memesan。" },
    { cat: "ktsp", root: "pakai（使用／穿戴）", target: "正式主動動詞 meN-", ans: "memakai", wrong: ["mempakai", "mepakai", "mengpakai"], tip: "K-T-S-P 脫落規則：p 遇到 mem- 脫落 → memakai（戴口罩 memakai masker）。" },
    { cat: "ktsp", root: "tukar（換錢）", target: "正式主動動詞 meN-", ans: "menukar", wrong: ["mentukar", "metukar", "mengtukar"], tip: "K-T-S-P 脫落規則：t 遇到 men- 脫落 → menukar。" },
    { cat: "meN", root: "baca（讀）", target: "主動動詞 meN-", ans: "membaca", wrong: ["memaca", "menbaca", "mengbaca"], tip: "b 不在 K-T-S-P 之列，所以不脫落！mem- ＋ baca → membaca。" },
    { cat: "meN", root: "beli（買）", target: "主動動詞 meN-", ans: "membeli", wrong: ["memeli", "menbeli", "mebeli"], tip: "b 不脫落，配鼻音 m → membeli。" },
    { cat: "meN", root: "bayar（付錢）", target: "主動動詞 meN-", ans: "membayar", wrong: ["memayar", "menbayar", "mebayar"], tip: "b 不脫落，mem- ＋ bayar → membayar。" },
    { cat: "ber", root: "ajar（教）", target: "不及物動詞 ber-（學習）", ans: "belajar", wrong: ["berajar", "beajar", "menajar"], tip: "印尼語必背特例：ber- ＋ ajar → belajar（r 變成 l）。" },
    { cat: "ber", root: "kerja（工作）", target: "不及物動詞 ber-（工作）", ans: "bekerja", wrong: ["berkerja", "belkerja", "mekerja"], tip: "詞根首音節已有 er 時，ber- 的 r 脫落 → bekerja。" },
    { cat: "ber", root: "wisata（觀光）", target: "不及物動詞 ber-（去旅遊）", ans: "berwisata", wrong: ["mewisata", "diwisata", "terwisata"], tip: "ber- ＋ wisata → berwisata（去旅遊）。" },
    { cat: "di", root: "bantu（幫忙）", target: "被動服務用語 di-（可以幫您嗎？）", ans: "dibantu", wrong: ["membantu", "berbantu", "bantuan"], tip: "Bisa dibantu? 使用被動前綴 di-，是印尼店員最常說的招呼語。" },
    { cat: "di", root: "minum（喝／服藥）", target: "被動醫囑 di-（這藥在飯後服用）", ans: "diminum", wrong: ["meminum", "minuman", "berminum"], tip: "Obat ini diminum sesudah makan（這藥在飯後被服用）。" },
    { cat: "di", root: "bersih（乾淨）", target: "被動使役 di-...-kan（必須先清潔）", ans: "dibersihkan", wrong: ["membersihkan", "kebersihan", "terbersih"], tip: "Luka ini harus dibersihkan dulu（傷口必須先被清潔）。" },
    { cat: "kean", root: "sehat（健康的）", target: "抽象名詞 ke-...-an（健康／衛生）", ans: "kesehatan", wrong: ["sehatan", "pesehatan", "bersehat"], tip: "醫用核心：ke- ＋ sehat ＋ -an → kesehatan（公共衛生 kesehatan masyarakat）。" },
    { cat: "kean", root: "dokter（醫生）", target: "學科名詞 ke-...-an（醫學）", ans: "kedokteran", wrong: ["dokteran", "pedokteran", "berdokter"], tip: "ke- ＋ dokter ＋ -an → kedokteran（醫學）；kedokteran gigi（牙醫學）。" },
    { cat: "kean", root: "perawat（護理師）", target: "學科名詞 ke-...-an（護理學）", ans: "keperawatan", wrong: ["perawatan", "berperawat", "diperawat"], tip: "ke- ＋ perawat ＋ -an → keperawatan（護理學）。" },
    { cat: "an", root: "makan（吃）", target: "名詞化 -an（食物）", ans: "makanan", wrong: ["memakan", "pemakan", "kemakanan"], tip: "動詞 ＋ -an 常構成受事名詞：makan → makanan（食物）。" },
    { cat: "an", root: "minum（喝）", target: "名詞化 -an（飲料）", ans: "minuman", wrong: ["meminum", "peminum", "keminuman"], tip: "minum ＋ -an → minuman（飲料）。" },
    { cat: "ter", root: "luka（傷口）", target: "非故意狀態 ter-（受傷）", ans: "terluka", wrong: ["meluka", "berluka", "kelukaan"], tip: "ter- 表示非故意造成的狀態：terluka（受傷了）。" },
    { cat: "nya", root: "harga（價格）", target: "定指詞尾 -nya（這個價錢）", ans: "harganya", wrong: ["hargaku", "berharga", "mengharga"], tip: "-nya 相當於英文的 the 或「它的」：Ini harganya berapa?。" }
  ];

  g.A = {
    FAMILIES,
    QUIZ_BANK,
    findFamily,
    categories: [
      ["all", "全部詞族"],
      ["ktsp", "meN- 鼻音脫落 (K-T-S-P)"],
      ["meN", "meN- 主動"],
      ["ber", "ber- 不及物／特例"],
      ["di", "di- 被動"],
      ["kean", "ke-...-an 醫用抽象名詞"],
      ["an", "-an 名詞化"],
      ["ter", "ter- 狀態"],
      ["kani", "-kan / -i 擴展"],
      ["nya", "-nya 定指"]
    ]
  };
})(window);
