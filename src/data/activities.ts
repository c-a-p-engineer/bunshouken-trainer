import type { CategoryId } from './questions'
export type ActivityMode='order'|'error'|'card'|'blank'|'match'
type Base={id:string;category:CategoryId;question:string;explanation:string}
export type Activity = Base & ({mode:'order';lines:string[]} | {mode:'error';lines:string[];bad:number;correction:string} | {mode:'card';meaning:string;example:string} | {mode:'blank';template:string;accepted:string[]} | {mode:'match';pairs:{left:string;right:string}[]})
export const ACTIVITIES:Activity[]=[
  {
    "id": "a001",
    "mode": "order",
    "category": "reading",
    "question": "種から芽が出るまでの説明を組み立てよう。",
    "lines": [
      "土に種をまき、水を与える。",
      "すると種が水を吸収して膨らむ。",
      "やがて種皮が破れ、根が出る。",
      "その後、地上に芽が伸びる。"
    ],
    "explanation": "「すると」「やがて」「その後」で時間の順序をたどる。"
  },
  {
    "id": "a002",
    "mode": "order",
    "category": "letter",
    "question": "忘れ物の問い合わせメールを組み立てよう。",
    "lines": [
      "昨日、貴施設を利用した者です。",
      "退館後、手袋を置き忘れたことに気付きました。",
      "灰色の手袋が届いていないか、ご確認いただけますでしょうか。",
      "お手数をおかけしますが、よろしくお願いいたします。"
    ],
    "explanation": "自己紹介・事情・依頼・結びの順で読み手が理解しやすい。"
  },
  {
    "id": "a003",
    "mode": "order",
    "category": "essay",
    "question": "食品ロスについて、事実・意見・論証・反論の順に並べよう。",
    "lines": [
      "家庭では食材を使い切れず廃棄する場合がある。",
      "私は購入前に冷蔵庫の中を確認する習慣が必要だと考える。",
      "在庫を把握すれば、同じ食材を重複して買うことを防ぎやすいからだ。",
      "確かに確認には手間がかかるが、買い物メモを使えば負担を減らせる。"
    ],
    "explanation": "第1段落は背景、第2段落は主張、第3段落は理由、第4段落は反対意見への応答。"
  },
  {
    "id": "a004",
    "mode": "order",
    "category": "reading",
    "question": "観察から仮説を確かめるまでの手順を並べよう。",
    "lines": [
      "朝の窓に水滴が付いていることに気付いた。",
      "室内外の温度差が水滴に関係するのではないかと考えた。",
      "そこで温度と水滴の量を数日間記録した。",
      "記録を比較し、仮説が妥当かを検討した。"
    ],
    "explanation": "観察→仮説→記録→検討。接続語だけでなく意味の流れを見る。"
  },
  {
    "id": "a005",
    "mode": "order",
    "category": "summary",
    "question": "文章の要点を保つ要約を組み立てよう。",
    "lines": [
      "古い写真は地域の変化を知る手がかりになる。",
      "しかし撮影場所が不明だと比較が難しい。",
      "そのため写真とともに場所や年代を記録することが重要だ。"
    ],
    "explanation": "価値→課題→結論の三文。逆接と因果を確認する。"
  },
  {
    "id": "a006",
    "mode": "order",
    "category": "letter",
    "question": "納品日の変更を伝える連絡を並べよう。",
    "lines": [
      "ご注文いただいた品の納品日についてご連絡いたします。",
      "部品の入荷が遅れ、予定日の納品が難しくなりました。",
      "新しい納品予定日は6月18日です。",
      "ご迷惑をおかけし、誠に申し訳ございません。"
    ],
    "explanation": "対象→理由→変更内容→謝罪。日付や主語を明確にする。"
  },
  {
    "id": "a007",
    "mode": "order",
    "category": "reading",
    "question": "問題と改善策の関係が伝わる順に並べよう。",
    "lines": [
      "野外の案内板は、雨で文字が読みにくくなることがあった。",
      "そこで、防水性の高い素材に交換した。",
      "交換後は雨天でも文字を確認しやすくなった。",
      "この結果を踏まえ、他の案内板への導入も検討する。"
    ],
    "explanation": "課題を先に提示し、対応・結果・今後の判断へ進む。"
  },
  {
    "id": "a008",
    "mode": "order",
    "category": "essay",
    "question": "賛否のある提案を説明する四段落を並べよう。",
    "lines": [
      "商店街では閉店後に照明が消え、通路が暗くなる場所がある。",
      "私は必要な場所に限って夜間照明を残すべきだと考える。",
      "通行人が足元や段差を確認しやすくなるためだ。",
      "電力費が増えるという懸念には、人感センサーや点灯時間の調整で対応できる。"
    ],
    "explanation": "背景・主張・理由・反対意見と反論の順。"
  },
  {
    "id": "a009",
    "mode": "error",
    "category": "grammar",
    "question": "敬語の誤りがある文をタップしよう。自社の担当者について取引先に伝える場面。",
    "lines": [
      "弊社の担当者が明日そちらへ伺います。",
      "資料を拝見いたしました。",
      "弊社の部長が資料をご覧になりました。",
      "ご確認いただきありがとうございます。"
    ],
    "bad": 2,
    "correction": "弊社の部長が資料を確認いたしました。",
    "explanation": "社外の相手に自社の部長の行為を述べるとき、自社の人を尊敬語で高めない。"
  },
  {
    "id": "a010",
    "mode": "error",
    "category": "grammar",
    "question": "主語と述語が対応していない文を見つけよう。",
    "lines": [
      "目的は記録の保存である。",
      "私の趣味は写真を撮ることだ。",
      "理由は雨が降ったからだ。",
      "今後の課題は説明を分かりやすく改善したい。"
    ],
    "bad": 3,
    "correction": "今後の課題は説明を分かりやすく改善することだ。",
    "explanation": "課題は、に対応する述語は「改善することだ」。"
  },
  {
    "id": "a011",
    "mode": "error",
    "category": "letter",
    "question": "案内の条件と矛盾する一文を選ぼう。条件：予約は前日まで。当日申込不可。参加費無料。",
    "lines": [
      "参加費は無料です。",
      "予約は前日までにお願いします。",
      "当日でも会場でお申し込みいただけます。",
      "受付にて予約名をお伝えください。"
    ],
    "bad": 2,
    "correction": "当日の申し込みは受け付けておりません。",
    "explanation": "前日までの予約が必要で当日申込はできない。"
  },
  {
    "id": "a012",
    "mode": "error",
    "category": "summary",
    "question": "元の事実から言い過ぎている文を選ぼう。調査：回答者20人中12人が新しい案内に満足と回答。",
    "lines": [
      "調査には20人が回答した。",
      "満足と回答したのは12人だった。",
      "回答者の過半数が満足と答えた。",
      "利用者全員が新しい案内に満足している。"
    ],
    "bad": 3,
    "correction": "今回の回答者の過半数が新しい案内に満足した。",
    "explanation": "回答者の一部の結果を利用者全員に一般化しない。"
  },
  {
    "id": "a013",
    "mode": "error",
    "category": "grammar",
    "question": "同じ意味の言葉が重複している文を選ぼう。",
    "lines": [
      "会議は午後に開催される。",
      "最初に資料を読む。",
      "必ず事前にあらかじめ予約してください。",
      "受付で番号を確認する。"
    ],
    "bad": 2,
    "correction": "必ず事前に予約してください。",
    "explanation": "事前に、あらかじめは意味が重なる。"
  },
  {
    "id": "a014",
    "mode": "error",
    "category": "reading",
    "question": "文章の主題から外れている一文を選ぼう。主題：道具を長く使う工夫。",
    "lines": [
      "使用後は汚れを拭き取る。",
      "傷んだ箇所は早めに修理する。",
      "私は昨日カレーを食べた。",
      "湿気の少ない場所で保管する。"
    ],
    "bad": 2,
    "correction": "（削除する）",
    "explanation": "食事の話は道具の手入れと関係がない。"
  },
  {
    "id": "a015",
    "mode": "error",
    "category": "essay",
    "question": "論証の根拠として不適切な文を見つけよう。主張：図書館の案内を改善するべきだ。",
    "lines": [
      "初めて来館した人が目的の棚を探しやすくなる。",
      "案内を見ても迷う人がいるという観察記録がある。",
      "案内を改善すべきなのは、改善すべきだからである。",
      "利用者の行動を観察して案内の改善点を検討できる。"
    ],
    "bad": 2,
    "correction": "迷う人を減らすため、棚の分類を案内に明示する必要がある。",
    "explanation": "主張をそのまま理由にすると循環論法になる。"
  },
  {
    "id": "a016",
    "mode": "error",
    "category": "grammar",
    "question": "時刻の条件を変えてしまっている書き換えを選ぼう。原文：15時までに受付を済ませる。",
    "lines": [
      "受付の期限は15時です。",
      "15時を過ぎる前または15時に受付を済ませてください。",
      "15時以降に受付を済ませてください。",
      "15時までに受付を完了してください。"
    ],
    "bad": 2,
    "correction": "15時までに受付を済ませてください。",
    "explanation": "「までに」は期限を表し、その時刻を含む。「以降」はその時刻以後。"
  },
  {
    "id": "a017",
    "mode": "card",
    "category": "vocab",
    "question": "画竜点睛（がりょうてんせい）",
    "meaning": "物事を完成させるための最後の大切な仕上げ。",
    "example": "説明資料の結論を加えることが画竜点睛となった。",
    "explanation": "意味を思い出してから裏面を確認する。"
  },
  {
    "id": "a018",
    "mode": "card",
    "category": "vocab",
    "question": "隔靴掻痒（かっかそうよう）",
    "meaning": "思い通りに届かず、もどかしいこと。",
    "example": "原因に触れない説明には隔靴掻痒の感がある。",
    "explanation": "意味を思い出してから裏面を確認する。"
  },
  {
    "id": "a019",
    "mode": "card",
    "category": "vocab",
    "question": "敷衍（ふえん）",
    "meaning": "意味を広げ、詳しく説明すること。",
    "example": "講師は短い定義を敷衍して説明した。",
    "explanation": "意味を思い出してから裏面を確認する。"
  },
  {
    "id": "a020",
    "mode": "card",
    "category": "vocab",
    "question": "僥倖（ぎょうこう）",
    "meaning": "思いがけない幸運。",
    "example": "偶然に資料が見つかったのは僥倖だった。",
    "explanation": "意味を思い出してから裏面を確認する。"
  },
  {
    "id": "a021",
    "mode": "card",
    "category": "vocab",
    "question": "言質（げんち）",
    "meaning": "後で証拠となるような相手の言葉。",
    "example": "担当者から期限について言質を得た。",
    "explanation": "意味を思い出してから裏面を確認する。"
  },
  {
    "id": "a022",
    "mode": "card",
    "category": "vocab",
    "question": "斟酌（しんしゃく）",
    "meaning": "事情や心情をくみ取って考慮すること。",
    "example": "個々の事情を斟酌して対応を決める。",
    "explanation": "意味を思い出してから裏面を確認する。"
  },
  {
    "id": "a023",
    "mode": "card",
    "category": "vocab",
    "question": "折衝（せっしょう）",
    "meaning": "利害の異なる相手と交渉すること。",
    "example": "関係者との折衝を重ねた。",
    "explanation": "意味を思い出してから裏面を確認する。"
  },
  {
    "id": "a024",
    "mode": "card",
    "category": "vocab",
    "question": "嚆矢（こうし）",
    "meaning": "物事の始まり、先駆け。",
    "example": "この取り組みが新制度の嚆矢となった。",
    "explanation": "意味を思い出してから裏面を確認する。"
  },
  {
    "id": "a025",
    "mode": "card",
    "category": "vocab",
    "question": "端緒（たんしょ）",
    "meaning": "物事が始まるきっかけ。",
    "example": "小さな疑問が調査の端緒になった。",
    "explanation": "意味を思い出してから裏面を確認する。"
  },
  {
    "id": "a026",
    "mode": "card",
    "category": "vocab",
    "question": "看過（かんか）",
    "meaning": "問題などを見過ごすこと。",
    "example": "重大な誤りを看過するわけにはいかない。",
    "explanation": "意味を思い出してから裏面を確認する。"
  },
  {
    "id": "a027",
    "mode": "card",
    "category": "vocab",
    "question": "杓子定規（しゃくしじょうぎ）",
    "meaning": "一定の基準にこだわり、柔軟性がないこと。",
    "example": "杓子定規な運用では例外に対応できない。",
    "explanation": "意味を思い出してから裏面を確認する。"
  },
  {
    "id": "a028",
    "mode": "card",
    "category": "vocab",
    "question": "満を持す（まんをじす）",
    "meaning": "十分に準備し、機会を待つ。",
    "example": "満を持して新しい企画を発表した。",
    "explanation": "意味を思い出してから裏面を確認する。"
  },
  {
    "id": "a029",
    "mode": "blank",
    "category": "grammar",
    "question": "逆接を表す接続詞を入力しよう。",
    "template": "準備を十分に行った。【　】、予想外の故障が起きた。",
    "accepted": [
      "しかし",
      "ところが",
      "それでも",
      "けれども",
      "だが",
      "それなのに"
    ],
    "explanation": "前の準備と予想外の結果の対比。"
  },
  {
    "id": "a030",
    "mode": "blank",
    "category": "grammar",
    "question": "自分が取引先に行くことを謙譲語で表そう。",
    "template": "明日、御社へ【　】ます。",
    "accepted": [
      "伺い",
      "うかがい",
      "参り",
      "まいり"
    ],
    "explanation": "伺う・参るは自分側の移動をへりくだって述べる表現。"
  },
  {
    "id": "a031",
    "mode": "blank",
    "category": "summary",
    "question": "具体例をまとめる上位語を入れよう。",
    "template": "鉛筆、消しゴム、定規などの【　】を用意する。",
    "accepted": [
      "文房具",
      "文具",
      "筆記用具"
    ],
    "explanation": "複数の具体例を包括できる語を使う。"
  },
  {
    "id": "a032",
    "mode": "blank",
    "category": "letter",
    "question": "予約の締切を数字で入力しよう。条件：開催日は7月20日、予約締切は7月17日。",
    "template": "ご予約は7月【　】日までにお願いいたします。",
    "accepted": [
      "17",
      "十七"
    ],
    "explanation": "開催日と予約締切を取り違えない。"
  },
  {
    "id": "a033",
    "mode": "blank",
    "category": "reading",
    "question": "前の内容の具体例を導く接続詞を入れよう。",
    "template": "道具の保管には工夫が必要だ。【　】、刃物には保護カバーを付けるとよい。",
    "accepted": [
      "例えば",
      "たとえば",
      "例として",
      "具体的には"
    ],
    "explanation": "一般論から具体例につなぐ表現。"
  },
  {
    "id": "a034",
    "mode": "blank",
    "category": "essay",
    "question": "反対意見を認める表現を入れよう。",
    "template": "【　】、費用はかかる。しかし、長期的には修理の回数を減らせる可能性がある。",
    "accepted": [
      "確かに",
      "たしかに",
      "なるほど",
      "もちろん"
    ],
    "explanation": "反対意見の一部を認めたうえで反論する譲歩の表現。"
  },
  {
    "id": "a035",
    "mode": "blank",
    "category": "grammar",
    "question": "「ことを調べて確かめる」の意味の熟語を入力しよう。",
    "template": "記録の正確性を【　】する。",
    "accepted": [
      "検証",
      "確認",
      "調査"
    ],
    "explanation": "記録が正しいかを調べて確かめる。"
  },
  {
    "id": "a036",
    "mode": "blank",
    "category": "letter",
    "question": "相手からの返信を求める丁寧な言葉を入力しよう。",
    "template": "お手数ですが、10日までにご【　】ください。",
    "accepted": [
      "返信",
      "へんしん",
      "回答",
      "かいとう",
      "返答",
      "へんとう",
      "連絡",
      "れんらく"
    ],
    "explanation": "相手に求める行動と期限を明示する。"
  },
  {
    "id": "a037",
    "mode": "blank",
    "category": "summary",
    "question": "文章中の条件を数字で答えよう。",
    "template": "会員は無料、非会員は500円。要約：非会員の参加費は【　】円。",
    "accepted": [
      "500",
      "五百"
    ],
    "explanation": "対象と金額を正確に保持する。"
  },
  {
    "id": "a038",
    "mode": "blank",
    "category": "reading",
    "question": "因果関係を示す接続詞を入れよう。",
    "template": "道路が凍結していた。【　】、バスの運行を見合わせた。",
    "accepted": [
      "そのため",
      "したがって",
      "そこで",
      "よって",
      "このため",
      "それで"
    ],
    "explanation": "凍結が原因、運行見合わせが結果。"
  },
  {
    "id": "a039",
    "mode": "order",
    "category": "reading",
    "question": "落語の説明を、用語の紹介から効果の説明へ組み立てよう。",
    "lines": [
      "落語では、演者が一人で複数の登場人物を演じる。",
      "その際、顔を向ける方向や声色を変える。",
      "例えば、右を向いた人物と左を向いた人物が会話するように演じる。",
      "こうした工夫によって、観客は登場人物の違いを理解できる。"
    ],
    "explanation": "概説→具体的な技法→例→効果の順。"
  },
  {
    "id": "a040",
    "mode": "order",
    "category": "letter",
    "question": "修理受付の手順を案内する文を並べよう。",
    "lines": [
      "まず、受付で故障の症状をお伝えください。",
      "その情報をもとに担当者が製品を点検します。",
      "点検後、修理費用の見積もりをお知らせします。",
      "見積もりにご同意いただいた後、修理を開始します。"
    ],
    "explanation": "手順の依存関係を確認する。見積もりへの同意は修理の前。"
  },
  {
    "id": "a041",
    "mode": "order",
    "category": "essay",
    "question": "利用者の異なる意見から提案を導く文章を並べよう。",
    "lines": [
      "集会所の利用者から、夜間も利用したいという要望が出た。",
      "一方、近隣住民からは夜間の騒音を心配する声が上がった。",
      "この二つの意見を踏まえ、夜間利用には時間と活動内容の制限を設けたい。",
      "そうすれば、利用機会の確保と生活環境への配慮を両立しやすい。"
    ],
    "explanation": "二つの意見→両者を踏まえた提案→期待する効果。"
  },
  {
    "id": "a042",
    "mode": "order",
    "category": "reading",
    "question": "古い地図を調査する説明を並べよう。",
    "lines": [
      "古い地図には、現在とは異なる道路が描かれていた。",
      "ただし、道路がいつ変わったかはその地図だけでは分からない。",
      "そこで、年代の異なる地図を複数用意して比較する。",
      "変化が現れる時期を絞り込む手がかりが得られる。"
    ],
    "explanation": "発見→資料の限界→調査方法→得られる情報。"
  },
  {
    "id": "a043",
    "mode": "order",
    "category": "summary",
    "question": "観察記録の要約を、現象・原因候補・留保の順に並べよう。",
    "lines": [
      "実験では、冷たい容器の外側に水滴が付いた。",
      "周囲の空気に含まれる水蒸気が冷えたことが原因と考えられる。",
      "ただし、この記録だけでは周囲の湿度と水滴の量の関係までは分からない。"
    ],
    "explanation": "観察した事実と考えられる原因、未確認事項を分ける。"
  },
  {
    "id": "a044",
    "mode": "order",
    "category": "letter",
    "question": "予約確認の返信を、問い合わせへの回答から補足へ並べよう。",
    "lines": [
      "お問い合わせいただいた予約について、確認いたしました。",
      "ご予約は8月12日14時で承っております。",
      "当日は開始時刻の10分前までに受付へお越しください。",
      "遅れる場合は、事前に受付へご連絡ください。"
    ],
    "explanation": "回答を先に示し、その後に当日の行動と例外時の連絡を置く。"
  },
  {
    "id": "a045",
    "mode": "order",
    "category": "reading",
    "question": "資料の読み取りから判断までの文章を並べよう。",
    "lines": [
      "ある店舗では雨の日の来店者数が晴れの日より少なかった。",
      "しかし、雨の日には平日が多かった。",
      "そのため天候だけが来店者数の差の原因とは断定できない。",
      "曜日をそろえた比較を行う必要がある。"
    ],
    "explanation": "観測→交絡要因→判断の留保→追加検証。"
  },
  {
    "id": "a046",
    "mode": "order",
    "category": "essay",
    "question": "防災訓練について意見文を組み立てよう。",
    "lines": [
      "避難経路を知っていても、実際に歩いたことがない人がいる。",
      "私は地域の防災訓練に経路確認を取り入れるべきだと考える。",
      "実際に歩けば段差や狭い道など、地図だけでは分かりにくい点を確認できる。",
      "時間が取れない人には短い区間だけでも歩く機会を設けるとよい。"
    ],
    "explanation": "背景→意見→理由→参加の負担への対応。"
  },
  {
    "id": "a047",
    "mode": "error",
    "category": "grammar",
    "question": "主語と述語のねじれを見つけよう。",
    "lines": [
      "私の目標は毎日読書することだ。",
      "参加者の希望は開始時刻の変更である。",
      "この装置の特徴は軽く持ち運びやすくしたい。",
      "調査の目的は原因を明らかにすることだ。"
    ],
    "bad": 2,
    "correction": "この装置の特徴は軽く持ち運びやすいことだ。",
    "explanation": "特徴の説明と、改良したいという希望が混在している。特徴を述べる文に整える。"
  },
  {
    "id": "a048",
    "mode": "error",
    "category": "letter",
    "question": "変更通知の中で条件を取り違えた文を選ぼう。旧会場はA館、新会場はB館。開始は13時のまま。",
    "lines": [
      "会場をA館からB館へ変更いたします。",
      "開始時刻は13時です。",
      "参加者はA館へお越しください。",
      "会場変更についてお詫び申し上げます。"
    ],
    "bad": 2,
    "correction": "参加者はB館へお越しください。",
    "explanation": "新しい会場へ案内する。"
  },
  {
    "id": "a049",
    "mode": "error",
    "category": "reading",
    "question": "引用と筆者の意見を混同した説明を選ぼう。原文：委員は延期を提案した。筆者は開催に賛成している。",
    "lines": [
      "委員が延期を提案した。",
      "筆者は開催に賛成している。",
      "筆者は延期を提案した。",
      "委員の提案と筆者の意見は異なる。"
    ],
    "bad": 2,
    "correction": "委員が延期を提案した。",
    "explanation": "意見の主体を取り違えない。"
  },
  {
    "id": "a050",
    "mode": "error",
    "category": "data",
    "question": "割合の説明で誤っている文を選ぼう。調査A：20人中10人。調査B：40人中20人。",
    "lines": [
      "Aの割合は50%である。",
      "Bの人数はAの2倍である。",
      "Bの割合はAの2倍である。",
      "両調査の割合は等しい。"
    ],
    "bad": 2,
    "correction": "Bの割合はAと等しい。",
    "explanation": "人数と母数の比を区別する。"
  },
  {
    "id": "a051",
    "mode": "error",
    "category": "summary",
    "question": "原文の限定を失った表現を見つけよう。原文：乾燥した日に一部の木材が割れることがある。",
    "lines": [
      "対象は一部の木材である。",
      "乾燥した日が条件である。",
      "割れる場合がある。",
      "木材は必ず割れる。"
    ],
    "bad": 3,
    "correction": "乾燥した日に一部の木材が割れる場合がある。",
    "explanation": "対象・条件・可能性を保つ。"
  },
  {
    "id": "a052",
    "mode": "error",
    "category": "grammar",
    "question": "二重否定の意味を誤って説明した文を選ぼう。",
    "lines": [
      "「行かないわけではない」は行く可能性を残す。",
      "「知らないわけではない」はある程度知っていることを示す。",
      "「必要ないわけではない」は絶対に不要という意味だ。",
      "「できないわけではない」は可能性を認める表現だ。"
    ],
    "bad": 2,
    "correction": "「必要ないわけではない」は必要性を完全には否定しない。",
    "explanation": "二重否定を単純な否定と混同しない。"
  },
  {
    "id": "a053",
    "mode": "error",
    "category": "essay",
    "question": "根拠の範囲を超えた結論を選ぼう。架空の調査：一つの教室で照明変更後、読書しやすいと答えた生徒が増えた。",
    "lines": [
      "この教室で読書しやすいという回答が増えた。",
      "照明の変更が関係した可能性がある。",
      "すべての学校で必ず同じ結果が得られる。",
      "他の教室でも検証する価値がある。"
    ],
    "bad": 2,
    "correction": "他の教室で同様の結果が得られるかは検証が必要である。",
    "explanation": "限定された調査から普遍的な結果を断定しない。"
  },
  {
    "id": "a054",
    "mode": "error",
    "category": "letter",
    "question": "相手への依頼として、敬語の方向が不適切な文を選ぼう。",
    "lines": [
      "ご都合をお知らせください。",
      "ご確認いただけますでしょうか。",
      "私の資料を拝見してください。",
      "ご検討のほど、お願いいたします。"
    ],
    "bad": 2,
    "correction": "私の資料をご覧ください。",
    "explanation": "拝見は自分側の見る行為に使う謙譲語。"
  },
  {
    "id": "a055",
    "mode": "card",
    "category": "vocab",
    "question": "糊塗（こと）",
    "meaning": "不都合なことを一時的に取り繕うこと。",
    "example": "問題の糊塗ではなく、原因の解消が必要だ。",
    "explanation": "意味を思い出してから裏面で確認する。"
  },
  {
    "id": "a056",
    "mode": "card",
    "category": "vocab",
    "question": "膠着（こうちゃく）",
    "meaning": "物事が固定し、進展しない状態。",
    "example": "交渉が膠着状態に陥った。",
    "explanation": "意味を思い出してから裏面で確認する。"
  },
  {
    "id": "a057",
    "mode": "card",
    "category": "vocab",
    "question": "肝要（かんよう）",
    "meaning": "非常に重要であること。",
    "example": "条件を正確に把握することが肝要だ。",
    "explanation": "意味を思い出してから裏面で確認する。"
  },
  {
    "id": "a058",
    "mode": "card",
    "category": "vocab",
    "question": "寡聞（かぶん）",
    "meaning": "見聞が狭いこと。",
    "example": "寡聞にしてその事例を知らなかった。",
    "explanation": "意味を思い出してから裏面で確認する。"
  },
  {
    "id": "a059",
    "mode": "card",
    "category": "vocab",
    "question": "帰趨（きすう）",
    "meaning": "物事が最終的に向かうところ。",
    "example": "議論の帰趨を見守る。",
    "explanation": "意味を思い出してから裏面で確認する。"
  },
  {
    "id": "a060",
    "mode": "card",
    "category": "vocab",
    "question": "逡巡（しゅんじゅん）",
    "meaning": "決心がつかず、ためらうこと。",
    "example": "判断を前に逡巡した。",
    "explanation": "意味を思い出してから裏面で確認する。"
  },
  {
    "id": "a061",
    "mode": "card",
    "category": "vocab",
    "question": "不文律（ふぶんりつ）",
    "meaning": "文章で明示されていないが守られている規則。",
    "example": "その職場には助け合いの不文律があった。",
    "explanation": "意味を思い出してから裏面で確認する。"
  },
  {
    "id": "a062",
    "mode": "card",
    "category": "vocab",
    "question": "玉石混交（ぎょくせきこんこう）",
    "meaning": "優れたものとそうでないものが入り混じること。",
    "example": "情報は玉石混交なので出典を確かめる。",
    "explanation": "意味を思い出してから裏面で確認する。"
  },
  {
    "id": "a063",
    "mode": "card",
    "category": "vocab",
    "question": "是々非々（ぜぜひひ）",
    "meaning": "立場にとらわれず、正しいものを正しい、誤りを誤りと判断すること。",
    "example": "是々非々の姿勢で提案を検討する。",
    "explanation": "意味を思い出してから裏面で確認する。"
  },
  {
    "id": "a064",
    "mode": "card",
    "category": "vocab",
    "question": "人口に膾炙する（じんこうにかいしゃする）",
    "meaning": "広く人々に知られ、口にされること。",
    "example": "その詩は長く人口に膾炙してきた。",
    "explanation": "意味を思い出してから裏面で確認する。"
  },
  {
    "id": "a065",
    "mode": "card",
    "category": "vocab",
    "question": "一縷（いちる）",
    "meaning": "ごくわずかなもの。",
    "example": "一縷の望みを託す。",
    "explanation": "意味を思い出してから裏面で確認する。"
  },
  {
    "id": "a066",
    "mode": "card",
    "category": "vocab",
    "question": "軋轢（あつれき）",
    "meaning": "意見などの食い違いによって生じる不和。",
    "example": "部署間の軋轢を減らすため話し合った。",
    "explanation": "意味を思い出してから裏面で確認する。"
  },
  {
    "id": "a067",
    "mode": "blank",
    "category": "vocab",
    "question": "内容を短くまとめることを表す二字熟語を入れよう。",
    "template": "話の要点を短く【　】する。",
    "accepted": [
      "要約",
      "ようやく",
      "集約",
      "しゅうやく"
    ],
    "explanation": "内容の中心を短くまとめる。"
  },
  {
    "id": "a068",
    "mode": "blank",
    "category": "grammar",
    "question": "動詞「見る」の謙譲語を使おう。",
    "template": "先ほど資料を【　】しました。",
    "accepted": [
      "拝見",
      "はいけん"
    ],
    "explanation": "自分側が見る行為をへりくだって述べる。"
  },
  {
    "id": "a069",
    "mode": "blank",
    "category": "data",
    "question": "百分率を数字で入力しよう。",
    "template": "回答者50人中、30人が賛成した。賛成割合は【　】％。",
    "accepted": [
      "60",
      "六十"
    ],
    "explanation": "30÷50×100＝60%。"
  },
  {
    "id": "a070",
    "mode": "blank",
    "category": "letter",
    "question": "相手に伝える曜日ではなく、締切日を入れよう。条件：提出期限9月25日、会議9月28日。",
    "template": "資料は9月【　】日までにご提出ください。",
    "accepted": [
      "25",
      "二十五"
    ],
    "explanation": "会議日ではなく提出期限を伝える。"
  },
  {
    "id": "a071",
    "mode": "blank",
    "category": "grammar",
    "question": "前の内容を別の言葉で説明する接続詞を入れよう。",
    "template": "この仕組みは事前予約制である。【　】、予約していない人は利用できない。",
    "accepted": [
      "つまり",
      "すなわち",
      "言い換えれば",
      "いいかえれば",
      "要するに",
      "ようするに"
    ],
    "explanation": "前文の意味を具体的に言い換える。"
  },
  {
    "id": "a072",
    "mode": "blank",
    "category": "reading",
    "question": "二つの立場の対比を示す接続表現を入れよう。",
    "template": "利用者は手軽さを重視する。【　】、管理者は安全性を重視する。",
    "accepted": [
      "一方",
      "一方で",
      "いっぽう",
      "いっぽうで",
      "これに対して",
      "他方",
      "他方で",
      "それに対して",
      "対照的に"
    ],
    "explanation": "異なる立場の判断基準を並べる。"
  },
  {
    "id": "a073",
    "mode": "blank",
    "category": "summary",
    "question": "原文の条件を残そう。原文：雨天のときに限り屋内で開催する。",
    "template": "【　】の場合に限り、屋内で開催する。",
    "accepted": [
      "雨天",
      "うてん",
      "雨",
      "あめ"
    ],
    "explanation": "例外が適用される条件を省かない。"
  },
  {
    "id": "a074",
    "mode": "blank",
    "category": "essay",
    "question": "「仮定」を表す語を入れよう。",
    "template": "【　】、全員が同じ時間に来館するとすれば、受付が混雑する可能性がある。",
    "accepted": [
      "仮に",
      "かりに",
      "もし",
      "万が一",
      "まんがいち"
    ],
    "explanation": "事実ではなく条件付きの想定だと明示する。"
  },
  {
    "id": "a075",
    "mode": "blank",
    "category": "grammar",
    "question": "慣用句を完成させよう。",
    "template": "長く続いた交渉がようやく決着し、肩の【　】が下りた。",
    "accepted": [
      "荷",
      "に"
    ],
    "explanation": "肩の荷が下りるは責任や心配から解放されること。"
  },
  {
    "id": "a076",
    "mode": "blank",
    "category": "vocab",
    "question": "文章を修正する表現を入れよう。",
    "template": "誤解を招く表現に【　】を入れて、文章を改善する。",
    "accepted": [
      "修正",
      "しゅうせい",
      "訂正",
      "ていせい",
      "手",
      "て"
    ],
    "explanation": "修正を入れる、手を入れるなど、文章を改める表現。"
  },
  {
    "id": "a077",
    "mode": "blank",
    "category": "data",
    "question": "増加した人数を数字で答えよう。",
    "template": "先月の利用者は80人、今月は92人。増加人数は【　】人。",
    "accepted": [
      "12",
      "十二"
    ],
    "explanation": "92−80＝12人。増加率とは異なる。"
  },
  {
    "id": "a078",
    "mode": "blank",
    "category": "letter",
    "question": "「受け取る」の謙譲語を使おう。",
    "template": "ご送付いただいた書類を【　】いたしました。",
    "accepted": [
      "拝受",
      "はいじゅ"
    ],
    "explanation": "拝受は受け取ることをへりくだって表す。"
  },
  {
    "id": "a079",
    "mode": "match",
    "category": "vocab",
    "question": "慣用句と意味を結びつけよう。",
    "pairs": [
      {
        "left": "水を差す",
        "right": "物事の勢いをそぐ"
      },
      {
        "left": "骨を折る",
        "right": "苦労して努力する"
      },
      {
        "left": "目をつぶる",
        "right": "承知の上で見逃す"
      }
    ],
    "explanation": "体の部分などを含む慣用句は、文字どおりではなく文脈上の意味を覚える。"
  },
  {
    "id": "a080",
    "mode": "match",
    "category": "vocab",
    "question": "対義語のペアを作ろう。",
    "pairs": [
      {
        "left": "抽象",
        "right": "具体"
      },
      {
        "left": "主観",
        "right": "客観"
      },
      {
        "left": "供給",
        "right": "需要"
      }
    ],
    "explanation": "概念の対比に注目する。"
  },
  {
    "id": "a081",
    "mode": "match",
    "category": "vocab",
    "question": "熟語と意味を結びつけよう。",
    "pairs": [
      {
        "left": "踏襲",
        "right": "従来の方法を受け継ぐ"
      },
      {
        "left": "刷新",
        "right": "古いものを改めて新しくする"
      },
      {
        "left": "折衷",
        "right": "異なる案のよい部分を取り入れる"
      }
    ],
    "explanation": "変更の仕方を表す語を区別する。"
  },
  {
    "id": "a082",
    "mode": "match",
    "category": "grammar",
    "question": "接続語と働きを結びつけよう。",
    "pairs": [
      {
        "left": "したがって",
        "right": "結果を示す"
      },
      {
        "left": "ところで",
        "right": "話題を転じる"
      },
      {
        "left": "ただし",
        "right": "条件や例外を加える"
      }
    ],
    "explanation": "接続語の働きから文の関係を読む。"
  },
  {
    "id": "a083",
    "mode": "match",
    "category": "grammar",
    "question": "動詞と尊敬語を結びつけよう。",
    "pairs": [
      {
        "left": "食べる",
        "right": "召し上がる"
      },
      {
        "left": "言う",
        "right": "おっしゃる"
      },
      {
        "left": "見る",
        "right": "ご覧になる"
      }
    ],
    "explanation": "尊敬語は相手側の行為を高める。"
  },
  {
    "id": "a084",
    "mode": "match",
    "category": "grammar",
    "question": "文末と表現の働きを結びつけよう。",
    "pairs": [
      {
        "left": "〜だろう",
        "right": "推量"
      },
      {
        "left": "〜なさい",
        "right": "指示・命令"
      },
      {
        "left": "〜てもよい",
        "right": "許可"
      }
    ],
    "explanation": "文末表現から書き手の意図を判別する。"
  },
  {
    "id": "a085",
    "mode": "match",
    "category": "reading",
    "question": "文章中の表現と役割を結びつけよう。",
    "pairs": [
      {
        "left": "例えば、夏には…",
        "right": "具体例"
      },
      {
        "left": "要するに、…",
        "right": "要点のまとめ"
      },
      {
        "left": "その反面、…",
        "right": "異なる側面との対比"
      }
    ],
    "explanation": "文脈をつなぐ表現を手がかりに構成を読む。"
  },
  {
    "id": "a086",
    "mode": "match",
    "category": "essay",
    "question": "論説文の要素と役割を結びつけよう。",
    "pairs": [
      {
        "left": "主張",
        "right": "何を支持するか"
      },
      {
        "left": "論拠",
        "right": "なぜ支持するか"
      },
      {
        "left": "反論",
        "right": "異なる意見に応答する"
      }
    ],
    "explanation": "主張・論拠・反論を区別して書く。"
  },
  {
    "id": "a087",
    "mode": "match",
    "category": "data",
    "question": "統計用語と意味を結びつけよう。",
    "pairs": [
      {
        "left": "平均値",
        "right": "合計を件数で割った値"
      },
      {
        "left": "中央値",
        "right": "並べた値の中央（偶数なら中央2値の平均）"
      },
      {
        "left": "最頻値",
        "right": "最も多く現れる値"
      }
    ],
    "explanation": "資料の代表値はそれぞれ異なる性質を持つ。"
  },
  {
    "id": "a088",
    "mode": "match",
    "category": "letter",
    "question": "通信文の要素と役割を結びつけよう。",
    "pairs": [
      {
        "left": "件名",
        "right": "連絡の用件を示す"
      },
      {
        "left": "宛名",
        "right": "受取人を示す"
      },
      {
        "left": "署名",
        "right": "差出人を示す"
      }
    ],
    "explanation": "誰が誰に何を伝えるかを明確にする。"
  },
  {
    "id": "a089",
    "mode": "match",
    "category": "summary",
    "question": "具体例と上位概念を結びつけよう。",
    "pairs": [
      {
        "left": "すずめ・つばめ",
        "right": "鳥類"
      },
      {
        "left": "杉・松",
        "right": "針葉樹"
      },
      {
        "left": "砂糖・塩",
        "right": "調味料"
      }
    ],
    "explanation": "要約では適切な上位語で例をまとめられる。"
  },
  {
    "id": "a090",
    "mode": "match",
    "category": "reading",
    "question": "文章の性質を結びつけよう。",
    "pairs": [
      {
        "left": "昨日の参加者は30人だった。",
        "right": "事実の記述"
      },
      {
        "left": "参加費を下げるべきだ。",
        "right": "提案"
      },
      {
        "left": "来月は参加者が増えるかもしれない。",
        "right": "推測"
      }
    ],
    "explanation": "事実・提案・推測を混同しない。"
  }
]
