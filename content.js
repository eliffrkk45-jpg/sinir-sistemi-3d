/* ============ Bilgi kartları (kullanıcı tıklayınca açılır) ============ */
const BCAM = { target: [0, -3, -1.5], dist: 36, yaw: 0.75, pitch: 0.28 };
const SAG = { target: [0, -3.5, -2], dist: 33, yaw: Math.PI / 2, pitch: 0.04 };
const LAT = { target: [0, -2, -1.5], dist: 33, yaw: 1.45, pitch: 0.12 };
const TOPICS = [
  { n: 1, name: 'Duyu · Ara · Motor Nöron', short: 'Nöron çeşitleri', scene: 'neuron', cam: { target: [2.5, 0.5, 0], dist: 44, yaw: 0.12, pitch: 0.12 }, view: { mode: 3 }, img: ['img/neuron.jpg', 'Slayt 1 görseli: nöron'],
    parts: [
      { key: 'sensory', label: 'Duyu nöronu', color: '#5aa9ff', ids: ['sensory'], blocks: [
        { h: 'Görevi', t: ['Reseptörlerde (deri, göz, kulak vb.) oluşan uyarıyı <b>merkezi sinir sistemine</b> (beyin ve omurilik) taşır.', 'Merkezcil (afferent) nörondur.'] },
        { h: 'Yapısı', t: ['Dendriti uzun, aksonu kısadır.', 'Hücre gövdesi omuriliğin dışında, <b>arka kök gangliyonunda</b> bulunur.', 'Dendritinin ucunda reseptör yer alır.'] },
        { h: 'Bulunduğu yer', t: ['Dendriti deri ve organlarda, aksonu omuriliğe (arka kökten) girer.'] }] },
      { key: 'inter', label: 'Ara nöron', color: '#ff7ccc', ids: ['inter'], blocks: [
        { h: 'Görevi', t: ['Duyu ve motor nöronlar arasında bağlantı kurar.', 'Gelen bilgiyi değerlendirir, uygun yanıtı hazırlar.', 'Öğrenme, düşünme ve bellek gibi karmaşık işlemler ara nöronlarla gerçekleşir.'] },
        { h: 'Yapısı', t: ['Genellikle kısa dendritli ve kısa aksonludur.'] },
        { h: 'Bulunduğu yer', t: ['Yalnızca <b>merkezi sinir sisteminde</b> (beyin ve omuriliğin gri cevherinde).', 'Sinir sistemindeki nöronların büyük çoğunluğunu oluşturur.'] }] },
      { key: 'motor', label: 'Motor nöron', color: '#ffb941', ids: ['motor'], blocks: [
        { h: 'Görevi', t: ['Merkezi sinir sisteminden aldığı emri <b>efektörlere</b> (kas, bez) iletir.', 'Merkezkaç (efferent) nörondur.'] },
        { h: 'Yapısı', t: ['Çok sayıda kısa dendriti, uzun bir aksonu vardır.', 'Hücre gövdesi merkezi sinir sisteminde (omuriliğin ön boynuzunda) bulunur.', 'Akson ucu kasta <b>motor son plak</b> ile sonlanır.'] },
        { h: 'Bulunduğu yer', t: ['Aksonu omuriliğin ön kökünden çıkarak kas veya bezlere uzanır.'] }] },
      { key: 'structure', label: 'Nöron yapısı', color: '#43e0ff', ids: ['motor'], subs: [
        { label: 'Dendrit', ids: ['motor.dendrite'], text: 'Diğer nöronlardan ya da reseptörlerden gelen uyarıyı alıp hücre gövdesine taşır. Kısa ve dallıdır.' },
        { label: 'Hücre gövdesi', ids: ['motor.soma'], text: 'Çekirdek ve organelleri taşır, nöronun yaşamsal faaliyetlerini yönetir.' },
        { label: 'Akson', ids: ['motor.axon'], text: 'Uyarıyı hücre gövdesinden uzağa, diğer nörona ya da efektöre iletir. Tek ve uzundur.' },
        { label: 'Miyelin kılıf', ids: ['motor.myelin'], text: 'Aksonu saran yağlı, yalıtkan kılıftır. Uyarı iletimini hızlandırır.' },
        { label: 'Ranvier boğumu', ids: ['motor.ranvier'], text: 'Miyelin kılıfın kesintiye uğradığı noktalardır. Uyarı bu boğumlar arasında sıçrayarak ilerler.' },
        { label: 'Akson ucu', ids: ['motor.terminal'], text: 'Uyarı burada nörotransmitter salgılanarak sonraki hücreye aktarılır.' }] }] },

  { n: 2, name: 'Refleks Yayı', short: 'İletim yolu · iki nöronlu refleks', scene: 'neuron', cam: { target: [2.5, 0.5, 0], dist: 44, yaw: 0.12, pitch: 0.12 }, view: { mode: 3 },
    actions: [{ a: 'play', l: '▶ Refleksi oynat' }, { a: 'slow', l: 'Yavaş çekim' }],
    parts: [
      { key: 'arc', label: 'Refleks yayı', color: '#43e0ff', ids: ['sensory', 'inter', 'motor', 'muscle', 'receptor', 'cord'], mode: 3, blocks: [
        { h: 'Tanım', t: ['Uyarıya karşı isteğimiz dışında, ani ve hızlı verilen tepkiye <b>refleks</b> denir.', 'Refleks merkezi omurilik (ya da beyin sapı) olduğundan yanıt, bilgi beyne ulaşmadan oluşur.'] },
        { h: 'İletim yolu', ol: ['<b>Reseptör</b> uyarıyı algılar.', '<b>Duyu nöronu</b> uyarıyı arka kökten omuriliğe taşır.', '<b>Ara nöron</b> (omurilik) uyarıyı motor nörona aktarır.', '<b>Motor nöron</b> emri ön kökten çıkarıp efektöre iletir.', '<b>Efektör</b> (kas ya da bez) yanıtı verir.'] },
        { h: 'Örnek', t: ['Elin sıcak bir cisme değip hızla çekilmesi.'] }] },
      { key: 'two', label: 'İki nöronlu refleks', color: '#ffb941', ids: ['sensory', 'motor', 'muscle', 'receptor', 'cord'], mode: 2, blocks: [
        { h: 'Özellik', t: ['Ara nöron yoktur; duyu nöronu motor nöronla doğrudan sinaps yapar.', 'Tek sinaps olduğu için en hızlı refleks türüdür.'] },
        { h: 'Örnek', t: ['Diz kapağı (patellar) refleksi.'] }] }] },

  { n: 3, name: 'Merkezi Sinir Sistemi', short: 'Beyin ve omurilik', scene: 'brain', cam: { target: [0, -8, -2], dist: 50, yaw: 0.75, pitch: 0.22 }, view: {}, focus: ['cns'], img: ['img/figure.jpg', 'Slayt 1 görseli: sinir sistemi'],
    parts: [
      { key: 'cns', label: 'Genel', color: '#43e0ff', ids: ['cns'], blocks: [
        { h: 'Elemanları', t: ['<b>Beyin</b> ve <b>omurilik</b>.'] },
        { h: 'Görevi', t: ['Vücudun bilgi işleme ve karar verme merkezidir.', 'Duyu bilgisini yorumlar, yanıtı oluşturur.'] },
        { h: 'Korunması', t: ['Kafatası ve omurga, beyin zarları ile BOS tarafından korunur.'] }] },
      { key: 'brain', label: 'Beyin', color: '#ff8fa3', ids: ['brain'], blocks: [
        { h: 'Bölümleri', t: ['Ön beyin, orta beyin ve arka beyin.'] },
        { h: 'Yapısı', t: ['Dışta <b>gri cevher</b> (nöron gövdeleri), içte <b>beyaz cevher</b> (miyelinli aksonlar) bulunur.'] }] },
      { key: 'cord', label: 'Omurilik', color: '#ffe08a', ids: ['spinal'], blocks: [
        { h: 'Yapısı', t: ['Omurga kanalı içinde, omurilik soğanının devamıdır.', 'Gri cevher içte (kelebek şeklinde), beyaz cevher dışta yer alır.'] },
        { h: 'Görevi', t: ['Beyin ile vücut arasında bilgi taşır.', 'Refleks merkezidir.', 'Ondan 31 çift omurilik siniri çıkar.'] }] }] },

  { n: 4, name: 'BOS', short: 'Beyin omurilik sıvısı', scene: 'brain', cam: SAG, view: { cut: 1, flow: 1 }, focus: ['bos'],
    actions: [{ a: 'flow', l: 'BOS akışı' }],
    parts: [
      { key: 'bos', label: 'BOS', color: '#6fe3ff', ids: ['bos', 'bosSub'], blocks: [
        { h: 'Yapısı', t: ['Berrak, renksiz, sulu bir sıvıdır; glikoz ve tuz içerir, protein oranı çok düşüktür.', 'Beyin karıncıklarındaki <b>koroid pleksuslarda</b> kandan süzülerek üretilir.'] },
        { h: 'Bulunduğu yerler', t: ['Beyin karıncıkları', 'Omuriliğin merkezi kanalı', 'Örümcek ağı zarı ile ince zar arasındaki boşluk'] },
        { h: 'Görevleri', t: ['Darbelere karşı <b>amortisör</b> görevi yapar, beyni sıvıda yüzdürür.', 'Beyin ve omuriliği besler, atıkları uzaklaştırır.', 'Kimyasal ortamı ve basıncı dengede tutar.'] }] },
      { key: 'flow', label: 'Dolaşım', color: '#43e0ff', ids: ['bos', 'bosSub'], blocks: [
        { h: 'Yol', ol: ['Yan karıncıklarda üretilir.', '3. karıncığa, oradan dar bir kanalla 4. karıncığa geçer.', 'Omuriliğin merkezi kanalına ve beyin çevresindeki boşluğa dağılır.', 'Üst taraftan damar sistemine geri emilir.'] }] }] },

  { n: 5, name: 'Beyin Zarları', short: 'Meninges', scene: 'brain', cam: { target: [0, 0.5, -0.5], dist: 33, yaw: 2.55, pitch: 0.32 }, view: { mening: 1 }, focus: ['mening'],
    parts: [
      { key: 'all', label: 'Genel', color: '#43e0ff', ids: ['mening'], blocks: [
        { h: 'Yapısı', t: ['Beyin ve omuriliği saran <b>3 katlı</b> zar sistemidir (meninges).', 'Dıştan içe: <b>sert zar → örümcek ağı zarı → ince zar</b>.'] },
        { h: 'Görevleri', t: ['Beyni ve omuriliği korur.', 'İnce zar damarlarıyla beslenmeye yardım eder.', 'Zarlar arasındaki boşluk BOS ile dolu olduğundan darbeleri sönümler.'] },
        { h: 'İlgili hastalık', t: ['Zarların iltihabına <b>menenjit</b> denir.'] }] },
      { key: 'skull', label: 'Kafatası', color: '#f1e9c8', ids: ['skull'], blocks: [{ h: 'Not', t: ['Zarların dışındaki sert kemik koruma katmanıdır.'] }] },
      { key: 'dura', label: 'Sert zar', color: '#b88cf2', ids: ['dura'], blocks: [{ h: '1. zar (dura mater)', t: ['En dıştaki, kafatasına yakın zardır.', 'Kalın ve sağlamdır, kan damarları içerir.'] }] },
      { key: 'arachnoid', label: 'Örümcek ağı zarı', color: '#dfe6ff', ids: ['arachnoid', 'bosSub'], blocks: [{ h: '2. zar (araknoid)', t: ['Ortadaki, örümcek ağına benzeyen ince zardır.', 'Altındaki boşlukta BOS bulunur.'] }] },
      { key: 'pia', label: 'İnce zar', color: '#ff7a8a', ids: ['pia'], blocks: [{ h: '3. zar (pia mater)', t: ['Beyin yüzeyine yapışıktır, girintileri izler.', 'Çok ince ve damardan zengindir; beyni besler.'] }] }] },

  { n: 6, name: 'Ön Beyin', short: 'Uç beyin · ara beyin', scene: 'brain', cam: SAG, view: { cut: 1, xray: 0 }, focus: ['forebrain'], img: ['img/brain.jpg', 'Slayt 1 görseli: beyin'],
    parts: [
      { key: 'forebrain', label: 'Ön beyin', color: '#43e0ff', ids: ['forebrain'], blocks: [{ h: 'Bölümleri', t: ['<b>Uç beyin</b> (büyük beyin) ve <b>ara beyin</b>.'] }] },
      { key: 'cerebrum', label: 'Uç beyin', color: '#ff8fa3', ids: ['cerebrum'], blocks: [
        { h: 'Yapısı', t: ['Sağ ve sol olmak üzere iki yarım küreden oluşur.', 'Kıvrımlı (girus ve sulkus) yüzeyi alanı genişletir.', 'Dışta gri cevher (korteks), içte beyaz cevher bulunur.'] },
        { h: 'Görevleri', t: ['Düşünme, akıl yürütme, öğrenme ve bellek', 'İstemli hareketler, konuşma', 'Duyuların algılanması ve duygular', 'Sağ yarım küre vücudun sol, sol yarım küre sağ tarafını denetler.'] }] },
      { key: 'corpus', label: 'Nasırlı cisim', color: '#f3f0e6', ids: ['corpus'], blocks: [{ h: 'Üst bağlantı', t: ['İki yarım küreyi birbirine bağlayan yoğun sinir lifi demetidir.', 'Yarım küreler arası bilgi alışverişini sağlar.'] }] },
      { key: 'fornix', label: 'Beyin üçgeni', color: '#ffe27a', ids: ['fornix'], blocks: [{ h: 'Alt bağlantı', t: ['Nasırlı cismin altında, yarım küreleri bağlayan lif demetidir.', 'Bellek ve öğrenme ile ilişkilidir.'] }] },
      { key: 'dien', label: 'Ara beyin', color: '#b48cff', ids: ['thalamus', 'hypothalamus'], blocks: [{ h: 'Bölümleri', t: ['Talamus ve hipotalamus (8. konu).'] }] }] },

  { n: 7, name: 'Beyin Lobları', short: 'Alın · yan kafa · şakak · art kafa', scene: 'brain', cam: LAT, view: { lobes: 1 }, focus: [], img: ['img/brain.jpg', 'Slayt 1 görseli: beyin'],
    parts: [
      { key: 'frontal', label: 'Alın', color: '#4a85f2', ids: ['frontal'], blocks: [{ h: 'Alın (frontal) lobu', t: ['Beynin en büyük lobudur.', 'İstemli hareketlerin başlatılması', 'Planlama, karar verme, davranış kontrolü', 'Konuşmanın düzenlenmesi'] }] },
      { key: 'parietal', label: 'Yan kafa', color: '#4cc766', ids: ['parietal'], blocks: [{ h: 'Yan kafa (parietal) lobu', t: ['Dokunma, basınç, ağrı, sıcaklık duyularının algılanması', 'Uzay algısı ve yön bulma'] }] },
      { key: 'temporal', label: 'Şakak', color: '#f7a233', ids: ['temporal'], blocks: [{ h: 'Şakak (temporal) lobu', t: ['İşitme', 'Koku', 'Bellek ve dili anlama'] }] },
      { key: 'occipital', label: 'Art kafa', color: '#ec4552', ids: ['occipital'], blocks: [{ h: 'Art kafa (oksipital) lobu', t: ['Görme merkezidir.', 'Gözden gelen görüntü burada algılanır ve yorumlanır.'] }] }] },

  { n: 8, name: 'Ara Beyin', short: 'Talamus · hipotalamus', scene: 'brain', cam: SAG, view: { cut: 1 }, focus: ['thalamus', 'hypothalamus'],
    parts: [
      { key: 'thalamus', label: 'Talamus', color: '#b48cff', ids: ['thalamus'], blocks: [{ h: 'Görevleri', t: ['Duyu bilgilerinin (koku hariç) beyin kabuğuna iletildiği <b>aktarma merkezidir</b>.', 'Gelen bilgiyi süzer, ilgili bölgeye yönlendirir.'] }] },
      { key: 'hypothalamus', label: 'Hipotalamus', color: '#ff6aa8', ids: ['hypothalamus'], blocks: [{ h: 'Görevleri', t: ['Homeostazinin merkezidir: vücut sıcaklığı, açlık-tokluk, susuzluk, uyku-uyanıklık.', 'Hipofiz bezini kontrol ederek hormon salgısını düzenler.', 'Otonom sinir sisteminin üst merkezidir.'] }] }] },

  { n: 9, name: 'Orta Beyin', short: 'Beyin sapının üst bölümü', scene: 'brain', cam: SAG, view: { cut: 1 }, focus: ['midbrain'],
    parts: [{ key: 'midbrain', label: 'Orta beyin', color: '#ff7ccc', ids: ['midbrain'], blocks: [
      { h: 'Yapısı', t: ['Ön beyin ile arka beyin arasında, beyin sapının en üstündedir.', 'Üst yüzünde dört tümsek (kolikulus) bulunur.'] },
      { h: 'Görevleri', t: ['Göz hareketleri ve göz bebeğinin ışığa göre daralıp genişlemesi', 'Görme ve işitme ile ilgili refleksler (ani ses ve ışığa başı çevirme)', 'Kas tonusu ve vücut dengesinin ayarlanması'] }] }] },

  { n: 10, name: 'Arka Beyin', short: 'Beyincik · pons · omurilik soğanı', scene: 'brain', cam: SAG, view: { cut: 1 }, focus: ['hindbrain'],
    parts: [
      { key: 'hind', label: 'Arka beyin', color: '#43e0ff', ids: ['hindbrain'], blocks: [{ h: 'Bölümleri', t: ['Beyincik, pons (Varol köprüsü) ve omurilik soğanı.'] }] },
      { key: 'cerebellum', label: 'Beyincik', color: '#ff7a6a', ids: ['cerebellum'], blocks: [
        { h: 'Yapısı', t: ['Beyin sapının arkasında, kafatasının arka-alt kısmındadır.', 'İki yarım küre ve ortadaki solucan (vermis) bölümünden oluşur.'] },
        { h: 'Görevleri', t: ['Denge ve vücut duruşu', 'Kasların uyumlu çalışması (koordinasyon), kas tonusu', 'Hareketi başlatmaz, düzenler. Hasarında denge bozukluğu ve titreme görülür.'] }] },
      { key: 'pons', label: 'Pons', color: '#5ab8ff', ids: ['pons'], blocks: [{ h: 'Kısaca', t: ['Beyin, beyincik ve omurilik arasında köprü görevi yapar (11. konu).'] }] },
      { key: 'medulla', label: 'Omurilik soğanı', color: '#4fe39a', ids: ['medulla'], blocks: [{ h: 'Kısaca', t: ['Yaşamsal faaliyetlerin merkezidir (12. konu).'] }] }] },

  { n: 11, name: 'Pons', short: 'Varol köprüsü', scene: 'brain', cam: SAG, view: { cut: 1 }, focus: ['pons'],
    parts: [{ key: 'pons', label: 'Pons', color: '#5ab8ff', ids: ['pons'], blocks: [
      { h: 'Yapısı', t: ['Orta beyin ile omurilik soğanı arasında, beyincikin önündedir.', 'Ön yüzü şişkindir.'] },
      { h: 'Görevleri', t: ['Beyin, beyincik ve omurilik arasında bilgi köprüsüdür.', 'Omurilik soğanıyla birlikte solunum ritmini düzenler.', 'Yüz ve çiğneme kasları ile ilgili sinirlerin çıkış merkezidir.', 'Uyku ve uyanıklığın düzenlenmesine katılır.'] }] }] },

  { n: 12, name: 'Omurilik Soğanı', short: 'Beyin sapının alt bölümü', scene: 'brain', cam: SAG, view: { cut: 1 }, focus: ['medulla'],
    parts: [{ key: 'medulla', label: 'Omurilik soğanı', color: '#4fe39a', ids: ['medulla'], blocks: [
      { h: 'Yapısı', t: ['Pons ile omurilik arasında, omuriliğin beyindeki devamıdır.'] },
      { h: 'Görevleri', t: ['Kalp atışı, solunum ve kan basıncının düzenlenmesi (yaşamsal merkezler)', 'Yutma, öksürme, hapşırma ve kusma refleksleri', 'Sinir yolları burada çaprazlaşır: sağ beyin yarısı vücudun sol tarafını yönetir.', 'Hasarı ölümcül olabilir.'] }] }] },

  { n: 13, name: 'Çevresel Sinir Sistemi', short: 'Kafa ve omurilik sinirleri', scene: 'body', cam: { target: [0, 108, 0], dist: 245, yaw: 0.3, pitch: 0.08 }, view: {}, focus: ['cranial', 'spinalN'], img: ['img/figure.jpg', 'Slayt 1 görseli: sinir sistemi'],
    parts: [
      { key: 'pns', label: 'Genel', color: '#43e0ff', ids: ['cranial', 'spinalN'], blocks: [
        { h: 'Elemanları', t: ['Beyinden ve omurilikten çıkan <b>sinirler</b>.'] },
        { h: 'Görevi', t: ['Merkezi sinir sistemini vücut ile bağlar.', '<span style="color:#7fd8ff">Mavi noktalar</span> duyu bilgisini merkeze, <span style="color:#ffbb55">turuncu noktalar</span> motor emri organlara taşır.'] }] },
      { key: 'cranial', label: 'Kafa sinirleri', color: '#ffc83d', ids: ['cranial'], blocks: [{ h: '12 çift', t: ['Beyinden (çoğu beyin sapından) çıkar.', 'Baş ve boyun bölgesindeki göz, kulak, burun, dil, yüz kasları gibi yapılara gider.', 'Duyu, motor ya da karışık olabilir.', 'Vagus siniri kalp, akciğer ve sindirim organlarına kadar uzanır.'] }] },
      { key: 'spinal', label: 'Omurilik sinirleri', color: '#ffb941', ids: ['spinalN'], blocks: [{ h: '31 çift', t: ['8 boyun, 12 sırt, 5 bel, 5 kuyruk sokumu (sakral), 1 koksiks.', 'Hepsi <b>karışık sinirdir</b>: arka kökten duyu, ön kökten motor lif taşır.', 'Gövde ve kol-bacaklara dağılır.'] }] },
      { key: 'som', label: 'İşleyişe göre', color: '#9bd0ff', ids: ['cranial', 'spinalN'], blocks: [{ h: 'Sınıflandırma', t: ['<b>Somatik:</b> istemli, iskelet kaslarını ve deri duyusunu kapsar.', '<b>Otonom:</b> istemsiz, iç organları yönetir (14. konu).'] }] }] },

  { n: 14, name: 'Otonom Sinir Sistemi', short: 'Sempatik · parasempatik', scene: 'body', cam: { target: [0, 122, 0], dist: 110, yaw: 0.3, pitch: 0.08 }, view: {}, focus: ['heart', 'lungs', 'stomach', 'bladder', 'eye', 'symp', 'para'],
    actions: [{ a: 'ans:sym', l: 'Sempatik (stres)' }, { a: 'ans:para', l: 'Parasempatik (dinlenme)' }],
    parts: [
      { key: 'ans', label: 'Genel', color: '#43e0ff', ids: ['heart', 'lungs', 'stomach', 'bladder', 'eye', 'symp', 'para'], table: true, blocks: [
        { h: 'Özellikleri', t: ['İç organların, düz kasların ve bezlerin çalışmasını <b>isteğimiz dışında</b> yönetir.', 'Sempatik ve parasempatik sistemler organlar üzerinde <b>zıt etki</b> yapar.', 'Sempatik uçlarda noradrenalin, parasempatik uçlarda asetilkolin salgılanır.'] },
        { h: 'Örnekler', t: ['Uykuda nefes alıp vermenin sürmesi', 'Heyecanlanınca kalp atışının hızlanması', 'Mesane dolunca kasılıp boşalması'] }] },
      { key: 'symp', label: 'Sempatik', color: '#ff7a4a', ids: ['symp', 'heart', 'lungs', 'stomach', 'bladder', 'eye'], ans: 'sym', blocks: [{ h: 'Savaş ya da kaç', t: ['Stres, tehlike ve heyecanda vücudu harekete hazırlar.', 'Omuriliğin göğüs-bel bölgesinden çıkar; omurga yanındaki zincirde sinaps yapar.'] }] },
      { key: 'para', label: 'Parasempatik', color: '#4fe3c8', ids: ['para', 'heart', 'lungs', 'stomach', 'bladder', 'eye'], ans: 'para', blocks: [{ h: 'Dinlenme ve sindirim', t: ['Vücudu dinlendirir, enerjiyi korur, sindirimi artırır.', 'Beyin sapından (vagus gibi kafa sinirleri) ve omuriliğin kuyruk sokumu bölgesinden çıkar.'] }] }],
    table: [['Organ', 'Sempatik', 'Parasempatik'], ['Göz bebeği', 'Genişler', 'Daralır'], ['Kalp', 'Hızlanır', 'Yavaşlar'], ['Akciğer (hava yolu)', 'Genişler, solunum artar', 'Daralır, solunum yavaşlar'], ['Mide ve bağırsak', 'Hareket yavaşlar', 'Hareket ve salgı artar'], ['Mesane', 'Gevşer (idrar tutulur)', 'Kasılır (idrar boşalır)']] },
];
const HITMAP = {
  brain: { frontal: [7, 'frontal'], parietal: [7, 'parietal'], temporal: [7, 'temporal'], occipital: [7, 'occipital'], cerebellum: [10, 'cerebellum'], midbrain: [9, 'midbrain'], pons: [11, 'pons'], medulla: [12, 'medulla'], thalamus: [8, 'thalamus'], hypothalamus: [8, 'hypothalamus'], corpus: [6, 'corpus'], fornix: [6, 'fornix'], bos: [4, 'bos'], bosSub: [5, 'arachnoid'], dura: [5, 'dura'], arachnoid: [5, 'arachnoid'], pia: [5, 'pia'], skull: [5, 'skull'], spinal: [3, 'cord'], cerebrum: [6, 'cerebrum'] },
  neuron: { sensory: [1, 'sensory'], inter: [1, 'inter'], motor: [1, 'motor'], cord: [3, 'cns'], muscle: [2, 'arc'], skin: [2, 'arc'], receptor: [2, 'arc'], stimulus: [2, 'arc'] },
  body: { brain: [3, 'brain'], cord: [3, 'cord'], spinalN: [13, 'spinal'], cranial: [13, 'cranial'], heart: [14, 'ans'], lungs: [14, 'ans'], stomach: [14, 'ans'], bladder: [14, 'ans'], eye: [14, 'ans'], symp: [14, 'symp'], para: [14, 'para'] },
};
const NAMES = { frontal: 'Alın lobu', parietal: 'Yan kafa lobu', temporal: 'Şakak lobu', occipital: 'Art kafa lobu', cerebellum: 'Beyincik', midbrain: 'Orta beyin', pons: 'Pons', medulla: 'Omurilik soğanı', thalamus: 'Talamus', hypothalamus: 'Hipotalamus', corpus: 'Nasırlı cisim', fornix: 'Beyin üçgeni', bos: 'BOS / karıncıklar', bosSub: 'BOS aralığı', dura: 'Sert zar', arachnoid: 'Örümcek ağı zarı', pia: 'İnce zar', skull: 'Kafatası', spinal: 'Omurilik', cerebrum: 'Uç beyin', sensory: 'Duyu nöronu', inter: 'Ara nöron', motor: 'Motor nöron', cord: 'Omurilik', muscle: 'Kas (efektör)', skin: 'Deri', receptor: 'Reseptör', stimulus: 'Uyaran', brain: 'Beyin', spinalN: 'Omurilik sinirleri', cranial: 'Kafa sinirleri', heart: 'Kalp', lungs: 'Akciğer', stomach: 'Mide / bağırsak', bladder: 'Mesane', eye: 'Göz bebeği', symp: 'Sempatik zincir', para: 'Parasempatik sinirler' };
