import type { CategoryId } from './questions'
export type ActivityMode='order'|'error'|'card'|'blank'
type Base={id:string;category:CategoryId;question:string;explanation:string}
export type Activity = Base & ({mode:'order';lines:string[]} | {mode:'error';lines:string[];bad:number;correction:string} | {mode:'card';meaning:string;example:string} | {mode:'blank';template:string;accepted:string[]})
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
  }
]
