// Yerler, roller ve ipucu soruları. Görselleri art.js içinde, aynı sırayla.
// tags: ipucu sorularının hangi yerlere uyduğunu belirler.
export const PLACES = [
  { id: "alsancak", name: "Alsancak Barlar Sokağı", tags: "food pay loud night dress staff out", roles: [
    "Barmen", "Kapıdaki güvenlik", "Sokak müzisyeni", "Midyeci", "Hesabı ödemeden kaçan arkadaş"] },
  { id: "meyhane", name: "Meyhane", tags: "food pay loud night dress staff sit", roles: [
    "Garson", "Dertli müşteri", "Klarnetçi", "Masayı toplayan patron", "Şarkıya giren teyze"] },
  { id: "dugun", name: "Düğün Salonu", tags: "food loud night dress staff sit kids", roles: [
    "Gelin", "Damat", "Takı sayan teyze", "Halay başı", "Kameraman"] },
  { id: "yilbasi", name: "Yılbaşı Partisi", tags: "food loud night dress sit kids", roles: [
    "Sarhoş dayı", "Tombala çeken", "Ev sahibi", "Gürültüden şikâyetçi komşu", "Noel Baba kılığındaki kuzen"] },
  { id: "cajun", name: "Cajun Corner", tags: "food pay line staff sit kids", roles: [
    "Kasiyer", "Fritözcü", "Motokurye", "Ekstra sos isteyen müşteri", "10 dakikadır karar veremeyen"] },
  { id: "kumrucu", name: "Kumrucu", tags: "food pay line staff kids out", roles: [
    "Kumru ustası", "Çırak", "Gece acıkan öğrenci", "Kasada duran amca", "İlk kez gelen turist"] },
  { id: "kiraathane", name: "Kıraathane", tags: "food pay loud staff sit", roles: [
    "Çaycı", "Okeyde hile yapan", "Emekli amca", "Taşı düşüren acemi", "Kocasını almaya gelen teyze"] },
  { id: "caybahcesi", name: "Çay Bahçesi", tags: "food pay staff sit kids out", roles: [
    "Garson", "Çekirdek çitleyen teyze", "İlk buluşmadaki genç", "Torununu kovalayan dede", "Çiçek satan kadın"] },
  { id: "vapur", name: "Vapur", tags: "food pay line staff sit kids move out", roles: [
    "Kaptan", "Çaycı", "Martılara simit atan", "Telefonla bağıran yolcu", "Fotoğraf çeken turist"] },
  { id: "dolmus", name: "Dolmuş", tags: "pay line sit kids move loud", roles: [
    "Şoför", "Para uzatan yolcu", "Kapıda asılı kalan", "\"Müsait bir yerde\" diyen", "Uyuyakalan öğrenci"] },
  { id: "otogar", name: "Otogar", tags: "food pay line staff sit kids move loud", roles: [
    "Bilet satan çığırtkan", "Muavin", "Askere uğurlanan genç", "Ağlayan anne", "Otobüsü kaçıran yolcu"] },
  { id: "ucak", name: "Uçak", tags: "food pay line staff sit kids move", roles: [
    "Pilot", "Hostes", "Uçuştan korkan yolcu", "İniş alkışçısı", "Cam kenarını kapan"] },
  { id: "pazar", name: "Semt Pazarı", tags: "pay loud staff kids out", roles: [
    "Bağıran pazarcı", "Pazarlık yapan teyze", "Tezgâhtan tadan amca", "Zabıta", "Poşet taşıyan koca"] },
  { id: "market", name: "Süpermarket", tags: "pay line staff kids", roles: [
    "Kasiyer", "Reyon görevlisi", "Arabayla yarışan çocuk", "Sıra kapan teyze", "İndirim avcısı"] },
  { id: "plaj", name: "Plaj", tags: "food pay loud staff kids out", roles: [
    "Cankurtaran", "Mısırcı", "Güneşten yanan turist", "Şemsiyeyi açamayan baba", "Kumdan kale yapan çocuk"] },
  { id: "otel", name: "Beş Yıldızlı Otel", tags: "food pay line staff sit kids dress", roles: [
    "Resepsiyonist", "Bellboy", "Açık büfeyi süpüren müşteri", "Animatör", "Havlusuyla yer tutan"] },
  { id: "kamp", name: "Kamp Alanı", tags: "food loud kids out sit", roles: [
    "Ateşi yakamayan", "Gitar çalan", "Ayı var sanan", "Doğa uzmanı geçinen", "Şarj arayan"] },
  { id: "stadyum", name: "Stadyum", tags: "food pay line loud staff sit kids out", roles: [
    "Hakem", "Amigo", "Teknik direktör", "Simitçi", "Golü kaçıran forvet"] },
  { id: "sinema", name: "Sinema", tags: "food pay line staff sit kids", roles: [
    "Biletçi", "Mısır satan", "Filmi spoiler'layan", "Telefonu çalan", "Horlayan izleyici"] },
  { id: "lunapark", name: "Lunapark", tags: "food pay line loud staff kids out", roles: [
    "Gondolcu", "Balon satan", "Midesi bulanan", "Ayıcık kazanmaya çalışan", "Pamuk şekerci"] },
  { id: "hamam", name: "Hamam", tags: "pay staff sit", roles: [
    "Tellak", "Kese yaptırıp ağlayan", "Bekârlığa veda eden", "Göbek taşında uyuyan", "Havlucu"] },
  { id: "kuafor", name: "Kuaför", tags: "pay staff sit line kids", roles: [
    "Kuaför", "Saçını yanlış boyatan", "Dedikoducu müşteri", "Çırak", "Gelin başı yaptıran"] },
  { id: "spor", name: "Spor Salonu", tags: "pay loud staff", roles: [
    "Antrenör", "Aynada poz veren", "Ocak ayı üyesi", "Alet kapan", "Sadece duşa gelen"] },
  { id: "hastane", name: "Hastane", tags: "pay line staff sit kids", roles: [
    "Doktor", "Hemşire", "Google'dan teşhis koyan", "Refakatçi teyze", "İğneden korkan hasta"] },
  { id: "banka", name: "Banka", tags: "pay line staff sit dress", roles: [
    "Veznedar", "Güvenlik", "Kredi isteyen", "Sırası geçen amca", "Şube müdürü"] },
  { id: "karakol", name: "Karakol", tags: "line staff sit", roles: [
    "Komiser", "Polis memuru", "Cüzdanını çaldıran", "Yanlışlıkla getirilen", "Avukat"] },
  { id: "okul", name: "Okul", tags: "food line loud staff sit kids", roles: [
    "Matematik öğretmeni", "Müdür", "Kopya çeken öğrenci", "Kantinci", "Ödevini unutan"] },
  { id: "ofis", name: "Ofis", tags: "staff sit dress", roles: [
    "Patron", "Stajyer", "Toplantı seven müdür", "Bilgi işlemci", "Cuma 5'te mail atan"] },
  { id: "apartman", name: "Apartman Toplantısı", tags: "loud sit kids", roles: [
    "Yönetici", "Aidat ödemeyen", "Üst kattan şikâyetçi", "Kapıcı", "Çay servisi yapan"] },
  { id: "kizisteme", name: "Kız İsteme", tags: "food dress sit kids", roles: [
    "Terleyen damat", "Tuzlu kahve yapan gelin", "Sert baba", "Çok konuşan teyze", "Çikolatayı taşıyan kardeş"] },
];

// Soruyu olduğu gibi okuyan biri yeri ele vermesin: etiketli her soru en az 8 yere uymalı (testle kontrol edilir).
export const HINTS = [
  "Buraya en son ne zaman geldin?", "Buraya tek başına gelir misin?", "Burada en çok neye sinir olursun?",
  "Anneni buraya getirir misin?", "Burada bir saatten fazla kalır mısın?", "Burası şu an kalabalık mı?",
  "Burada kendini rahat hissediyor musun?", "Buraya gelirken ne giydin?", "Buradan bir an önce gitmek ister misin?",
  "Burası sana ne hissettiriyor?", "Burada biriyle tanışır mısın?", "Burayı bir arkadaşına önerir misin?",
  "Burada en çok kim yoruluyor sence?", "Burada telefonuna bakar mısın?", "Burası gündüz mü daha güzel, gece mi?",
  "Buraya geç kalsan sorun olur mu?", "Burada bağırsan ne olur?", "Burada fotoğraf çeker misin?",
  "Burası güzel kokuyor mu?", "Burada en son ne duydun?", "Burada kaç kişi var sence?", "Bugün burada işin ne?",
  "Yarın yine gelir misin?", "Burada patron kim?", "Buraya nasıl geldin?", "Burada gülmek ayıp mı?",
  "Burada başına ne gelse şaşırmazsın?", "Burada en çok kimden çekinirsin?", "Çocukken buraya gelmiş miydin?",
  "Burada sıkılır mısın?", "Eski sevgilini burada görsen ne yaparsın?", "Burada yanına ne almayı unutmazsın?",
  "Burayı tek kelimeyle anlatsan?", "Yanındaki kişi burada ne yapıyor?", "Burada olmaktan memnun musun?",
  "Buraya kaç yıldız verirsin?",
  ["pay", "Verdiğin paraya değer mi?"], ["pay", "Burası sence pahalı mı?"], ["pay", "Hesabı kim ödüyor?"],
  ["food", "Buraya aç mı geldin, tok mu?"], ["food", "Burada bir şey yedin mi?"],
  ["staff", "Çalışanlar sana iyi davrandı mı?"], ["staff", "Burada çalışmak ister miydin?"], ["staff", "Burada çalışanlar çok kazanıyor mu sence?"],
  ["line", "Çok bekledin mi?"], ["line", "Önüne biri geçse ne yaparsın?"],
  ["sit", "Yerin rahat mı?"], ["sit", "Yanında kimin oturmasını istersin?"], ["sit", "Burada uyuyabilir misin?"],
  ["loud", "Gürültü seni rahatsız ediyor mu?"], ["loud", "Buradan çıkınca başın ağrır mı?"], ["loud", "Burada sesini duyurabiliyor musun?"],
  ["kids", "Çocuklar burada ne yapar?"], ["kids", "Çocuğunla gelsen rahat eder misin?"],
  ["dress", "Buraya gelmeden aynaya baktın mı?"], ["dress", "Ayakkabıların buraya uygun mu?"],
  ["out", "Bugün hava buraya uygun mu?"], ["out", "Yağmur yağsa ne yaparsın?"],
].map(h => (Array.isArray(h) ? { tag: h[0], q: h[1] } : { q: h }));

// Shot Modu'nda içmeyenlere ya da sınırı dolanlara çıkan cezalar.
export const DARES = [
  "Bir sonraki tura kadar şarkı söyler gibi konuş", "Sağındaki kişiye 30 saniye boyunca iltifat et", "En iyi dayı taklidini yap",
  "Bir dakika boyunca haber spikeri gibi konuş", "Sessizce bir film anlat, biri bilene kadar bitmez", "Oturduğun yerden 20 saniye halay çek",
  "Gruptan birini taklit et, kim olduğunu bulsunlar", "Bir sonraki tura kadar herkese \"efendim\" diye hitap et", "Çocukken yaptığın en saçma şeyi anlat",
  "Pazarcı gibi bağırarak masadaki bir eşyayı sat", "10 squat yap, herkes saysın", "Bir sonraki tura kadar gülmek yasak",
  "Herkese su getir", "Robot gibi dans et, 20 saniye", "Kız istemeye gelmiş gibi konuşma yap", "Seçtikleri bir şarkının nakaratını söyle",
  "Bir dakika boyunca gözünü kırpmadan ciddi dur, herkes seni güldürsün", "Telefonundaki en eski selfie'yi göster", "Dolmuş şoförü gibi herkesi yerine oturt",
  "Bir sonraki tura kadar cümlelerini \"kaptan\" diye bitir", "Tekerleme söyle: Bu yoğurdu sarımsaklasak da mı saklasak", "Solundaki kişinin bir hareketini tur boyunca taklit et",
];

export const placeById = Object.fromEntries(PLACES.map(p => [p.id, p]));
export const hintsFor = p => HINTS.filter(h => !h.tag || p.tags.split(" ").includes(h.tag)).map(h => h.q);
