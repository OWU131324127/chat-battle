export const stories = [
  {
    id: 'momotaro',
    title: '桃太郎',
    subtitle: 'きびだんごと鬼退治の旅',
    emblem: '🍑',
    category: '日本のおとぎ話',
    description: '川から流れてきた桃から生まれた男の子が、仲間と鬼ヶ島をめざします。',
    romanceTargetField: 'newAlly',
    scenes: [
      {
        title: '川辺の大きな桃', place: 'むかしむかし · 川辺',
        opening: '洗濯をしていたおばあさんのところへ、川上から大きなものが流れてきました。',
        passage: '川から流れてきた{riverGift}を、おばあさんは{grandmaAction}。',
        fields: [
          { id: 'riverGift', label: '川から流れてきたもの', placeholder: '大きな桃', samples: ['大きな桃', '光る宝箱', 'ふしぎな卵'] },
          { id: 'grandmaAction', label: 'おばあさんの行動', placeholder: 'そっと拾い上げた', samples: ['そっと拾い上げた', '大事そうに抱えた', '家まで運んだ'] },
        ],
        reaction: 'おばあさんが{riverGift}を見つけた知らせを聞き、おじいさんも家から飛び出しました。',
      },
      {
        title: '桃から生まれた子', place: 'おじいさんとおばあさんの家',
        opening: '川から運んだ{riverGift}のそばに、元気な男の子が現れました。ふたりは驚きながらも、その子をあたたかく迎えました。',
        passage: 'ふたりは男の子を{childName}と名づけ、{childQuality}と評判の子に育てました。',
        fields: [
          { id: 'childName', label: '男の子の名前', placeholder: '桃太郎', samples: ['桃太郎', 'ももすけ', 'きらり丸'] },
          { id: 'childQuality', label: 'どんな子に育った？', placeholder: '元気', samples: ['元気', 'やさしい', '力持ち'] },
        ],
        reaction: '「{childQuality}」と町の人にほめられた{childName}は、広い世界へ出てみたくなりました。',
      },
      {
        title: '仲間との出会い', place: '鬼ヶ島へ続く道',
        opening: '「{childQuality}」とよくほめられる{childName}は、仲間を集めて鬼ヶ島へ向かうことにしました。',
        passage: '{childName}は{travelTreat}を分け、{newAlly}といっしょに鬼ヶ島をめざしました。',
        fields: [
          { id: 'travelTreat', label: '仲間に分けるもの', placeholder: 'きびだんご', samples: ['きびだんご', '焼きたてパン', '魔法の木の実'] },
          { id: 'newAlly', label: '仲間になった相手', placeholder: '犬', samples: ['犬', '空飛ぶねこ', 'しゃべるたぬき'] },
        ],
        reaction: '{newAlly}は{travelTreat}を受け取り、{childName}たちの旅に加わりました。',
      },
      {
        title: '鬼ヶ島の作戦', place: '鬼ヶ島',
        opening: '旅の仲間になった{newAlly}と{travelTreat}を手に、{childName}たちは鬼ヶ島に着きました。鬼たちが島の門を守っています。',
        passage: '門を守る鬼たちに対して、{battlePlan}作戦で立ち向かい、宝物を{treasureAction}。',
        fields: [
          { id: 'battlePlan', label: 'みんなの作戦', placeholder: '力を合わせる', samples: ['力を合わせる', '歌って仲直りする', '早口言葉で笑わせる'] },
          { id: 'treasureAction', label: '宝物をどうした？', placeholder: '村へ持ち帰りました', samples: ['村へ持ち帰りました', 'みんなに分けました', '島の図書館へ届けました'] },
        ],
        reaction: '{battlePlan}作戦がうまくいき、{childName}たちは鬼たちと仲直りしました。宝物を{treasureAction}。',
      },
    ],
  },
  {
    id: 'urashima',
    title: '浦島太郎',
    subtitle: '海の底の竜宮城へ',
    emblem: '🐢',
    category: '日本のおとぎ話',
    description: '助けた亀に連れられて、浦島太郎は不思議な海の世界を訪れます。',
    romanceTargetField: 'rescuedFriend',
    scenes: [
      {
        title: '浜辺の出会い', place: '海辺の村',
        opening: '浜辺を歩いていた浦島太郎は、困っている生きものを見つけました。',
        passage: '浜辺で困っていた{rescuedFriend}を、太郎は{rescueAction}あげました。',
        fields: [
          { id: 'rescuedFriend', label: '助けた相手', placeholder: '亀', samples: ['亀', '迷子のイルカ', '小さな人魚'] },
          { id: 'rescueAction', label: '助け方', placeholder: 'そっと海へ返して', samples: ['そっと海へ返して', '傷に薬をぬって', '安全な場所まで送って'] },
        ],
        reaction: '{rescuedFriend}は「ありがとう、{rescueAction}くれて」と太郎にお礼を言いました。',
      },
      {
        title: '海の底への招待', place: '青い海の中',
        opening: '太郎に{rescueAction}もらった{rescuedFriend}は、お礼に海の底へ案内しました。',
        passage: '太郎は{underseaRide}に乗って、{seaPlace}へ向かいました。',
        fields: [
          { id: 'underseaRide', label: '海の中の乗りもの', placeholder: '亀の背中', samples: ['亀の背中', 'イルカの背中', '貝がらの船'] },
          { id: 'seaPlace', label: '海の底にある場所', placeholder: '竜宮城', samples: ['竜宮城', 'さんごの図書館', '人魚の音楽会'] },
        ],
        reaction: '{underseaRide}に揺られて着いた{seaPlace}で、乙姫が太郎を出迎えました。',
      },
      {
        title: '竜宮城の宴', place: '海の底の御殿',
        opening: '{rescuedFriend}が太郎を{underseaRide}に乗せて案内した{seaPlace}では、乙姫が太郎を歓迎しました。',
        passage: '乙姫は{feastFood}をふるまい、おみやげに{souvenir}を渡しました。',
        fields: [
          { id: 'feastFood', label: '宴で食べたもの', placeholder: 'たいの刺身', samples: ['たいの刺身', '真珠のゼリー', '海ぶどうケーキ'] },
          { id: 'souvenir', label: 'もらったおみやげ', placeholder: '玉手箱', samples: ['玉手箱', '願いがかなう貝がら', '海の中が見える眼鏡'] },
        ],
        reaction: '{feastFood}を楽しんだ太郎は、{souvenir}を大切に持って帰ることにしました。',
      },
      {
        title: '浜辺に戻って', place: 'ふるさとの浜辺',
        opening: '{feastFood}を楽しみ、{souvenir}をおみやげにもらった太郎が地上へ戻ると、浜辺の景色はすっかり変わっていました。',
        passage: '太郎は{homecomingSight}を見つけ、{nextStep}ことにしました。',
        fields: [
          { id: 'homecomingSight', label: '浜辺で見つけたもの', placeholder: '古い松の木', samples: ['古い松の木', '見知らぬ町の看板', '昔の友だちの手紙'] },
          { id: 'nextStep', label: '太郎が次にすること', placeholder: '村で新しい友だちを探す', samples: ['村で新しい友だちを探す', '玉手箱を開けずにしまっておく', '新しい旅に出る'] },
        ],
        reaction: '{homecomingSight}を見つめた太郎は、{nextStep}と心に決めました。',
      },
    ],
  },
  {
    id: 'red_hood',
    title: '赤ずきん',
    subtitle: '森をぬけておばあさんの家へ',
    emblem: '🧺',
    category: 'ヨーロッパのおとぎ話',
    description: '森の道を歩く赤ずきん。寄り道の先で、思いがけない出会いが待っています。',
    romanceTargetField: 'forestFriend',
    scenes: [
      {
        title: '森へのおつかい', place: 'お母さんの家',
        opening: 'お母さんは赤ずきんに、おばあさんへの届けものを頼みました。',
        passage: '赤ずきんは{delivery}をかごに入れ、森の道に{trailSign}を見つけました。',
        fields: [
          { id: 'delivery', label: 'おばあさんへの届けもの', placeholder: '焼きたてのパン', samples: ['焼きたてのパン', 'いちごジャム', 'あたたかい毛布'] },
          { id: 'trailSign', label: '森で見つけた目印', placeholder: '青いリボン', samples: ['青いリボン', '光るきのこ', '小鳥の羽'] },
        ],
        reaction: '「{delivery}を届けに行くよ」と赤ずきんは{trailSign}をたどって森へ入りました。',
      },
      {
        title: '森で出会った相手', place: '木漏れ日の森',
        opening: '{delivery}をかごに入れた赤ずきんは、森の道で見つけた{trailSign}をたどって進みました。',
        passage: '道の途中で{forestFriend}に出会い、「{firstWords}」と声をかけました。',
        fields: [
          { id: 'forestFriend', label: '森で出会った相手', placeholder: 'おおかみ', samples: ['おおかみ', '森の案内人', 'しゃべるふくろう'] },
          { id: 'firstWords', label: '最初にかけた言葉', placeholder: 'こんにちは', samples: ['こんにちは', 'おばあさんの家はどっち？', 'この目印を知ってる？'] },
        ],
        reaction: '{forestFriend}は「{firstWords}」と返事をして、赤ずきんに道を教えました。',
      },
      {
        title: 'おばあさんの家', place: '森の奥の小さな家',
        opening: '「{firstWords}」と話した{forestFriend}に道を教えてもらい、赤ずきんはおばあさんの家に着きました。',
        passage: '家の中では{waitingPerson}が待っていて、赤ずきんは{delivery}を渡しました。',
        fields: [
          { id: 'waitingPerson', label: '家で待っていた人', placeholder: 'おばあさん', samples: ['おばあさん', 'おばあさんと森の友だち', '留守番中の子ねこ'] },
          { id: 'delivery', label: '届けたもの', placeholder: 'パン', samples: ['パン', 'ジャム', '毛布'] },
        ],
        reaction: '{waitingPerson}は{delivery}を受け取り、森であったことを聞かせてと頼みました。',
      },
      {
        title: '森からの帰り道', place: '森の出口',
        opening: '{delivery}を渡した{waitingPerson}に見送られ、赤ずきんは日が暮れる前に帰ることにしました。',
        passage: '帰り道で{foundThing}を見つけた赤ずきんは、{promise}と約束して家へ帰りました。',
        fields: [
          { id: 'foundThing', label: '帰り道で見つけたもの', placeholder: '色とりどりの花', samples: ['色とりどりの花', '森の小道', '落としものの鈴'] },
          { id: 'promise', label: '赤ずきんの約束', placeholder: 'また森に遊びに来る', samples: ['また森に遊びに来る', '寄り道をするときは連絡する', '次はみんなを案内する'] },
        ],
        reaction: '{foundThing}を手にした赤ずきんは、「{promise}」と笑顔で家路につきました。',
      },
    ],
  },
  {
    id: 'cinderella',
    title: 'シンデレラ',
    subtitle: '舞踏会からはじまる奇跡',
    emblem: '👠',
    category: 'ヨーロッパのおとぎ話',
    description: '魔法の助けを借りて舞踏会へ。シンデレラの夜が大きく動きだします。',
    romanceTargetField: 'dancePartner',
    scenes: [
      {
        title: '舞踏会のお知らせ', place: 'シンデレラの家',
        opening: 'お城で舞踏会が開かれることになり、町じゅうがその話でもちきりです。',
        passage: 'お城で{castleEvent}が開かれると知り、シンデレラは「{wish}」と願いました。',
        fields: [
          { id: 'castleEvent', label: 'お城で開かれる催し', placeholder: '春の舞踏会', samples: ['春の舞踏会', '星空の音楽会', '仮面舞踏会'] },
          { id: 'wish', label: 'シンデレラの願い', placeholder: '舞踏会へ行ってみたい', samples: ['舞踏会へ行ってみたい', 'すてきな服を着てみたい', '友だちを作りたい'] },
        ],
        reaction: '「{wish}」という願いを聞きつけて、やさしい魔法使いが現れました。',
      },
      {
        title: '魔法使いの贈り物', place: '庭のかぼちゃ畑',
        opening: '{castleEvent}のお知らせを聞き、「{wish}」と願ったシンデレラの前に魔法使いが現れました。',
        passage: '魔法使いは{rideSource}を馬車に変え、{magicOutfit}も用意しました。',
        fields: [
          { id: 'rideSource', label: '乗りものに変わったもの', placeholder: 'かぼちゃ', samples: ['かぼちゃ', '古い長ぐつ', '大きな木の実'] },
          { id: 'magicOutfit', label: '魔法で用意した服', placeholder: '銀色のドレス', samples: ['銀色のドレス', '星のマント', '花びらのワンピース'] },
        ],
        reaction: '{rideSource}は立派な馬車に変わり、{magicOutfit}を着たシンデレラはお城へ向かいました。',
      },
      {
        title: 'お城の舞踏会', place: 'きらびやかなお城',
        opening: '{rideSource}から変わった馬車に乗り、{magicOutfit}をまとったシンデレラはお城へ向かいました。',
        passage: 'シンデレラは{dancePartner}と{danceStyle}を踊り、楽しい時間を過ごしました。',
        fields: [
          { id: 'dancePartner', label: 'いっしょに踊った相手', placeholder: '王子さま', samples: ['王子さま', '旅の音楽家', 'お城のねこ'] },
          { id: 'danceStyle', label: 'どんなダンス？', placeholder: 'ワルツ', samples: ['ワルツ', 'くるくるダンス', '星空のダンス'] },
        ],
        reaction: '{dancePartner}は「{danceStyle}をもう一曲」と誘い、シンデレラは笑顔でうなずきました。',
      },
      {
        title: '階段に残ったもの', place: 'お城へ続く階段',
        opening: '{dancePartner}と{danceStyle}を踊るうちに夜がふけ、シンデレラは急いでお城をあとにしました。',
        passage: '階段には{lostThing}が残され、シンデレラは「{farewellWords}」とつぶやきました。',
        fields: [
          { id: 'lostThing', label: '階段に残したもの', placeholder: 'ガラスの靴', samples: ['ガラスの靴', '星のかんむり', '手紙の切れはし'] },
          { id: 'farewellWords', label: '帰りぎわのひとこと', placeholder: 'また会えますように', samples: ['また会えますように', '今夜はありがとう', '次は朝まで踊ろうね'] },
        ],
        reaction: '{lostThing}を見つけた{dancePartner}は、「{farewellWords}」という声を思い出しました。',
      },
    ],
  },
];
