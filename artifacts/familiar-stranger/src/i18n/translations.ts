export type Lang = "tr" | "en";

const translations = {
  tr: {
    // Onboarding
    "onboarding.selectLang": "Dil Seçin",
    "onboarding.selectLangSub": "Uygulama dilini seçin. Takma adınız bu dile göre oluşturulacaktır.",
    "onboarding.langTr": "Türkçe",
    "onboarding.langEn": "English",
    "onboarding.continue": "Devam Et",
    "onboarding.termsTitle": "Kullanıcı Sözleşmesi",
    "onboarding.accept": "Kabul Et ve Başla",
    "onboarding.accepting": "Hazırlanıyor...",
    "onboarding.scrollHint": "Sözleşmeyi okumak için kaydırın",
    "onboarding.tos": `KULLANICI SÖZLEŞMESİ

Son Güncelleme: Mart 2026

Bu uygulamayı kullanmadan önce lütfen aşağıdaki koşulları dikkatlice okuyun. Uygulamayı kullanmaya devam ederek bu sözleşmenin tamamını kabul etmiş sayılırsınız.

1. YAŞ KOŞULU
Bu uygulamayı kullanabilmek için en az 13 yaşında olmanız gerekmektedir. 13 yaşından küçük kullanıcıların uygulamayı kullanması kesinlikle yasaktır. Uygulamayı kullanarak 13 yaşından büyük olduğunuzu beyan etmiş olursunuz.

2. ANONİM KİMLİK
Familiar Stranger, kayıt gerektirmeyen anonim bir sohbet uygulamasıdır. Size rastgele atanmış bir takma ad verilir. Gerçek kişisel bilgileriniz (ad, soyad, e-posta, telefon vb.) hiçbir şekilde toplanmaz veya saklanmaz. Anonim kimliğiniz oturum boyunca geçerlidir.

3. KABUL EDİLEBİLİR KULLANIM
Uygulama üzerinden; taciz, tehdit, nefret söylemi, ayrımcılık, müstehcen içerik, kişisel bilgi paylaşımı (doxxing) veya herhangi bir yasadışı eylem gerçekleştirmek kesinlikle yasaktır. Bu kurallara aykırı davranışlar tespit edildiğinde, ilgili oturum sonlandırılabilir.

4. SORUMLULUK REDDİ
Uygulama, kullanıcılar arasında gerçekleşen sohbetlerin içeriğinden sorumlu tutulamaz. Kullanıcılar, yaptıkları paylaşımlardan tamamen kendileri sorumludur. Uygulama, üçüncü taraflarla yapılan görüşmelerden doğabilecek zararlardan muaftır.

5. VERİ GİZLİLİĞİ
Gerçek kimliğinize dair herhangi bir veri toplanmaz. Sohbet geçmişleri yalnızca anonim oturum kimliğinize bağlı olarak saklanır. Oturumunuzu sildiğinizde tüm ilişkili veriler erişilemez hale gelir.

6. SÖZLEŞMENİN DEĞİŞTİRİLMESİ
Bu sözleşme, önceden bildirimde bulunulmaksızın güncellenebilir. Güncel sözleşmeyi düzenli olarak kontrol etmeniz önerilir. Uygulamayı kullanmaya devam etmeniz, değişiklikleri kabul ettiğiniz anlamına gelir.

7. HİZMETİN SONLANDIRILMASI
Uygulama, herhangi bir sebep göstermeksizin hizmetini sona erdirme ya da değiştirme hakkını saklı tutar.

Bu sözleşmeyi anladığınızı ve kabul ettiğinizi onaylıyorsunuz.`,

    // Tabs
    "tab.discover": "Keşfet",
    "tab.messages": "Mesajlar",
    "tab.settings": "Ayarlar",

    // Discover
    "discover.title": "Bağlantı Bul",
    "discover.subtitle": "Ağdaki rastgele bir yabancıyla eşleş ve anonim sohbet et.",
    "discover.scanning": "Sinyal Taranıyor...",
    "discover.scanningSubtitle": "Başka bir yabancı aranıyor. Anonim kal, meraklı ol.",
    "discover.start": "Eşleşmeye Başla",
    "discover.cancel": "İptal Et",
    "discover.error": "Eşleşme servisine bağlanılamadı.",

    // Messages
    "messages.title": "Hafıza Günlükleri",
    "messages.emptyTitle": "Henüz iletim yok",
    "messages.emptySubtitle": "Bir yabancıyla bağlantı kurmak için Keşfet'e git.",
    "messages.error": "Konuşmalar yüklenemedi. Sinyaller zayıf.",
    "messages.exchanges": "alışveriş",
    "messages.ended": "Bitti",
    "messages.live": "Canlı",
    "messages.noMessages": "Henüz mesaj yok",

    // Settings
    "settings.avatarColor": "Avatar Rengi",
    "settings.nickname": "Görünen Ad",
    "settings.nicknameDesc": "Sadece sana görünen yerel takma ad. Sohbetlerde asıl adın kullanılır.",
    "settings.nicknamePlaceholder": "Takma adını yaz...",
    "settings.aboutTitle": "Tanıdık Yabancı Hakkında",
    "settings.aboutText": "Hesap yok. Takip yok. Boşluktaki yabancılarla bağlanıyorsun. Bir sohbet bittiğinde, salt okunur bir anıya dönüşür.",
    "settings.resetIdentity": "Kimliği Sıfırla",
    "settings.signOut": "Çıkış Yap",
    "settings.session": "Anonim Oturum Aktif",
    "settings.connections": "Bağlantılar",
    "settings.exchanges": "Mesajlar",
    "settings.language": "Uygulama Dili",
    "settings.confirmReset": "Kimliğini sıfırla? Yeni bir takma ad alacaksın. Hafıza günlüklerin erişilebilir kalacak.",
    "settings.confirmSignOut": "Tamamen çıkış yap? Mevcut oturumunu kaybedeceksin.",

    // Chat
    "chat.encryptedLine": "Şifreli Hat",
    "chat.transmit": "Sinyal gönder...",
    "chat.endChat": "Sohbeti Bitir",
    "chat.confirmEnd": "Bu konuşmayı kalıcı olarak sonlandır?",
    "chat.unknown": "Bilinmeyen Yabancı",
    "chat.ago": " önce",

    // Header
    "header.brand": "Tanıdık Yabancı",
  },

  en: {
    // Onboarding
    "onboarding.selectLang": "Choose Your Language",
    "onboarding.selectLangSub": "Select the app language. Your alias will be generated in this language.",
    "onboarding.langTr": "Türkçe",
    "onboarding.langEn": "English",
    "onboarding.continue": "Continue",
    "onboarding.termsTitle": "User Agreement",
    "onboarding.accept": "Accept & Begin",
    "onboarding.accepting": "Setting up...",
    "onboarding.scrollHint": "Scroll to read the full agreement",
    "onboarding.tos": `USER AGREEMENT

Last Updated: March 2026

Please read the following terms carefully before using this application. By continuing to use the app, you agree to all of the terms set out below.

1. AGE REQUIREMENT
You must be at least 13 years old to use this application. Use by anyone under 13 is strictly prohibited. By using the app, you confirm that you are 13 years of age or older.

2. ANONYMOUS IDENTITY
Familiar Stranger is an anonymous chat application that requires no registration. You are assigned a randomly generated alias. No real personal information (name, email, phone number, etc.) is collected or stored at any point. Your anonymous identity is valid for the duration of your session.

3. ACCEPTABLE USE
The following are strictly prohibited on this platform: harassment, threats, hate speech, discrimination, obscene content, sharing personal information of others (doxxing), or any illegal activity. Sessions found to be in violation of these rules may be terminated.

4. DISCLAIMER
The application cannot be held responsible for the content of conversations between users. Users are solely responsible for everything they share. The application is exempt from any damages arising from interactions with third parties.

5. DATA PRIVACY
No data relating to your real identity is collected. Chat histories are stored only in association with your anonymous session ID. When you delete your session, all related data becomes inaccessible.

6. CHANGES TO THIS AGREEMENT
This agreement may be updated without prior notice. You are encouraged to review it periodically. Continued use of the application constitutes acceptance of any changes.

7. TERMINATION OF SERVICE
The application reserves the right to discontinue or modify the service at any time without providing a reason.

By proceeding, you confirm that you have read and agree to this agreement.`,

    // Tabs
    "tab.discover": "Discover",
    "tab.messages": "Messages",
    "tab.settings": "Settings",

    // Discover
    "discover.title": "Find a Connection",
    "discover.subtitle": "Match with a random stranger across the network and chat anonymously.",
    "discover.scanning": "Scanning the Void...",
    "discover.scanningSubtitle": "Looking for another stranger. Stay anonymous, stay curious.",
    "discover.start": "Start Matchmaking",
    "discover.cancel": "Cancel Search",
    "discover.error": "Failed to connect to matchmaking service.",

    // Messages
    "messages.title": "Memory Logs",
    "messages.emptyTitle": "No transmissions yet",
    "messages.emptySubtitle": "Head to Discover to connect with a stranger.",
    "messages.error": "Failed to load conversations. The signals are weak.",
    "messages.exchanges": "exchanges",
    "messages.ended": "Ended",
    "messages.live": "Live",
    "messages.noMessages": "No messages yet",

    // Settings
    "settings.avatarColor": "Avatar Color",
    "settings.nickname": "Display Nickname",
    "settings.nicknameDesc": "A local alias visible only to you. Your stranger name is used in chats.",
    "settings.nicknamePlaceholder": "Your nickname...",
    "settings.aboutTitle": "About Familiar Stranger",
    "settings.aboutText": "No accounts. No tracking. You are connected to strangers in the void. Once a chat ends, it becomes a read-only memory.",
    "settings.resetIdentity": "Reset Identity",
    "settings.signOut": "Sign Out",
    "settings.session": "Anonymous Session Active",
    "settings.connections": "Connections",
    "settings.exchanges": "Exchanges",
    "settings.language": "App Language",
    "settings.confirmReset": "Reset your identity? You'll get a new stranger name. Your memory logs will remain accessible.",
    "settings.confirmSignOut": "Sign out completely? You will lose your current session.",

    // Chat
    "chat.encryptedLine": "Encrypted Line",
    "chat.transmit": "Transmit signal...",
    "chat.endChat": "End Chat",
    "chat.confirmEnd": "End this conversation permanently?",
    "chat.unknown": "Unknown Stranger",
    "chat.ago": " ago",

    // Header
    "header.brand": "Familiar Stranger",
  },
} as const;

export type TranslationKey = keyof typeof translations.en;
export default translations;
