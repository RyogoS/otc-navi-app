// React（リアクト）という道具箱から、2つの便利な道具を取り出す
// useState：データを入れておく「魔法の箱」を作る道具
// useEffect：画面が開いた時や、入力が変わった時に「自動で通信する」道具
import { useState, useEffect } from "react";
// Link：押すと、ページを読み直さずに別の URL（画面）へ移る「押せる文字」
// useSearchParams：URL の「?」から後ろ（例：?symptom=頭痛）を読み書きする道具
import { Link, useSearchParams } from "react-router";

// インターネットから届く「お薬データ」の形をあらかじめ決めておく設計図
// 「idは数字、nameは文字、categoryは分類、symptomsは症状のリストが入るよ！」と教えています
type Medicine = {
  id: number; // お薬の識別番号
  name: string; // お薬の名前（例："〇〇頭痛薬"）
  category: string | null; // お薬の種類・分類（例："解熱鎮痛薬"）
  symptoms: string[]; // 効く症状のリスト（例：["頭痛", "熱"]）
};

// 症状ボタンのカテゴリ1つ分（カテゴリ名と、その中の症状）
type SymptomCategory = {
  category: string; // カテゴリボタンに出す名前。DB の category と同じ字にする（ちがうと絞りこめない。例："外用鎮痛消炎薬"）
  symptoms: string[];  // 症状ボタン（例：["腰痛","肩こり"]）
}

// カテゴリボタン・症状ボタンに使うデータ
// ⚠️ 症状の文字は DB の symptoms と完全一致でないと検索されない（"痒み"などの表記ゆれに注意）
const categoryList: SymptomCategory[] = [
  { category: "外用鎮痛消炎薬", symptoms: ["腰痛", "肩こり", "筋肉痛", "関節痛"] },
  { category: "解熱鎮痛薬", symptoms: ["頭痛", "発熱", "生理痛", "歯痛"] },
  { category: "かぜ薬（のど・鼻）", symptoms: ["発熱", "頭痛", "のどの痛み", "せき", "たん", "鼻水", "鼻づまり", "くしゃみ", "悪寒"] },
  { category: "整腸・下痢・便秘薬", symptoms: ["下痢", "便秘"] },
  { category: "胃腸薬", symptoms: ["胃もたれ", "胸やけ", "食べすぎ", "胃痛", "腹痛"] },
  { category: "塗り薬", symptoms: ["かゆみ", "虫さされ", "湿疹", "かぶれ", "じんましん", "水虫", "いんきんたむし"] },
  { category: "アレルギー用薬", symptoms: ["花粉症", "じんましん", "湿疹", "かゆみ", "鼻水", "くしゃみ"] },
  { category: "目薬", symptoms: ["花粉症", "目のかゆみ", "目の充血", "目の疲れ", "目のかすみ", "ものもらい", "結膜炎"] }
];

export default function MedicineList() {
  // ── 0. URL のおまけ情報（?symptom=頭痛 など）を読み書きする ──
  // searchParams は「? から後ろ」をまとめた入れ物。get("symptom") で symptom= の値が取れる
  // 書いていないときは null になるので、?? で "" （文字なし）にしておく
  // setSearchParams は「? から後ろ」を書きかえる道具
  const [searchParams, setSearchParams] = useSearchParams();
  const urlSymptom = searchParams.get("symptom") ?? "";
  const urlCategory = searchParams.get("category") ?? "";

  // URL を書きかえる係（カテゴリボタン・症状ボタン・自由入力・クリアで使う）
  // 空のものは書かない（?category=&symptom= のような空っぽの項目を URL に残さない）
  // replace: true は「戻る」の記録を増やさず、今の URL を上書きする
  const writeUrl = (category: string, symptomText: string) => {
    const params: Record<string, string> = {};
    if (category) params.category = category;
    if (symptomText.trim()) params.symptom = symptomText.trim();
    setSearchParams(params, { replace: true });
  };

  // ── 1. データをしまっておく3つの魔法の箱（state） ──

  // お薬の一覧データを入れる箱（最初は空っぽ [] からスタート）
  const [medicines, setMedicines] = useState<Medicine[]>([]);

  // 検索欄に入力された文字（症状）を入れる箱（最初は URL の症状からスタート）
  const [symptom, setSymptom] = useState<string>(urlSymptom);

  // 選択されたカテゴリを入れる箱（最初は URL のカテゴリからスタート）
  const [selectedCategory, setSelectedCategory] = useState<string>(urlCategory);

  // 通信トラブルが起きた時のエラーメッセージを入れる箱
  const [errorBox, setError] = useState<string>("");

  // 画面読み込み時点
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // 打ち終わったあとの言葉で fetch する
  // （最初は URL の症状からスタート。URL に何もなければ "" で、今まで通り全件）
  const [debouncedSymptom, setDebouncedSymptom] = useState<string>(urlSymptom);

  // ── 2. 文字入力欄の監視係 ──
  // ユーザーが検索欄に文字を入力するたびに呼び出されて、文字の箱（symptom）を新しく書き換えます
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSymptom(e.target.value); // 入力された最新の文字を保存！
    // URL にもすぐ書く（カテゴリはそのまま残す）。上書き（replace）なので、1文字ごとに「戻る」の記録は増えない
    // 薬を探しに行く（fetch）のは、今まで通り打ち終わって1秒後
    writeUrl(selectedCategory, e.target.value);
  };

  // 選択症状を解除するクリアボタン
  const clearSelection = () => {
    setDebouncedSymptom("");
    setSymptom("");
    setSelectedCategory("");
    // URL も空にする（アドレスバーが「/」に戻る）
    writeUrl("", "");
  }

  // 選択されたカテゴリのデータを探す
  const selectedData = categoryList.find((oneCategory) => oneCategory.category === selectedCategory);

  // 画面に出す薬を、カテゴリで絞りこむ（サーバーからもらった medicines の中から、画面で選ぶ）
  // ・カテゴリを選んでいないとき → 全部出す
  // ・カテゴリを選んでいるとき → その薬の category が、選んだカテゴリと同じ字の薬だけ出す
  // 症状でしぼるのはサーバー（fetch）なので、両方えらぶと「カテゴリが合う かつ 症状が合う」薬だけが残る
  // 今は35件なので画面で絞る。薬がとても多くなったら、サーバー（api）で絞る形に変える
  // ↓ 下の2行は自分で書いた（filter で絞る → 選んでいなければ全部、選んでいれば絞った薬）
  const filteredMedicines: Medicine[] = medicines.filter((medicine) => medicine.category === selectedCategory);
  const shownMedicines : Medicine[] = selectedCategory === "" ? medicines : filteredMedicines;

  // ── 3. お薬データの注文係（useEffect） ──
  // 検索欄の文字（symptom）が変わるたびに、バックエンド（サーバー）にお薬データを貰いに行くよ！
  useEffect(() => {

    setIsLoading(true);
    // 指定した症状（symptom）に合うお薬をサーバーに注文する（fetch）
    fetch(`http://localhost:3000/medicines?symptom=${debouncedSymptom.trim()}`)
      .then((response) => {
        // サーバーから失敗の返事（500など）が来たらエラーにする
        if (!response.ok) {
          throw new Error(`薬の情報を取得できませんでした`);
        }
        // 無事にお返事が来たら、受け取ったデータをJavascriptで使える形（JSON）に変換する
        return response.json();
      })
      .then((data: Medicine[]) => {

        setIsLoading(false);
        // 届いたお薬データを「medicines」の箱に入れる
        setMedicines(data);
        // 成功したから、エラーメッセージの箱は空っぽ（きれいな状態）に戻す
        setError("");
      })
      .catch((error) => {

        setIsLoading(false);
        // もし通信失敗などの問題が起きたら、エラーの箱にメッセージを入れる
        setError(`薬の情報を取得できませんでした`);
        console.error(error); // パソコンの画面裏（コンソール）にも記録を残す
      });
  }, [debouncedSymptom]); // ← 打ち終わった文字（debouncedSymptom）が変わるたびに


  useEffect(() => {

    // 1. タイマーで予約して、予約番号を変数に入れる
    // 1秒（1000ミリ秒）後に実行
    const reservationNumber = setTimeout(() => {
      setDebouncedSymptom(symptom);
    }, 1000);

    // 2. 片付け係を return する（中身: その予約番号の予約を取り消す）
    return () => {
      clearTimeout(reservationNumber);
    }
  }, [symptom]);


  // ── 4. 画面（HTML）の見た目をつくる部分 ──
  return (
    <div>
      <h2>症状</h2>

      {/* カテゴリボタンを1つずつ順番に並べて表示する（map処理） */}
      {categoryList.map((oneCategory: SymptomCategory) => (
        <button key={oneCategory.category} onClick={() => {
          clearSelection();
          setSelectedCategory(oneCategory.category);
          // URL にも書く（?category=解熱鎮痛薬）。症状はまだ選んでいないので、カテゴリだけ
          writeUrl(oneCategory.category, "");
        }}
          style={{ backgroundColor: selectedCategory === oneCategory.category ? "lightblue" : undefined }}>
          {oneCategory.category}
        </button>
      ))}

      <div>
        {/* 症状ボタンを1つずつ順番に並べて表示する（map処理） */}
        {selectedData && selectedData.symptoms.map((option: string) => (
          <button key={option} onClick={() => {
            setSymptom(option);
            setDebouncedSymptom(option);
            // URL にも書く（?category=解熱鎮痛薬&symptom=頭痛）
            writeUrl(selectedCategory, option);
          }}
            style={{ backgroundColor: symptom === option ? "lightblue" : undefined }}>
            {option}
          </button>
        ))}
      </div>


      {/* 選択症状を解除するクリアボタン */}
      <button onClick={clearSelection}>
        クリア
      </button>

      {/* 検索用の入力欄 */}
      <input
        type="text"
        value={symptom}
        onChange={handleChange}
        placeholder="その他の症状"
      />

      {/* エラーメッセージの表示場所 */}
      <p>{errorBox}</p>

      {isLoading && <p>検索中...</p>}

      {/* 検索結果が0件のときだけ表示 */}
      {!isLoading
        && shownMedicines.length === 0
        && errorBox === ""
        && <p>該当する薬が見つかりませんでした</p>}

      {/* お薬データのリストを1つずつ順番に並べて表示する（map処理） */}
      <ul>
        {shownMedicines.map((medicine: Medicine) => (
          <li key={medicine.id}>
            {/* 薬の名前を押すと、その薬の詳細ページ（/medicines/背番号）へ移る */}
            {/* state は URL に出ない「見えないメモ」。今の ? から後ろ（symptom=頭痛 など）を持たせて、戻るときに使ってもらう */}
            <Link to={`/medicines/${medicine.id}`} state={{ listSearch: searchParams.toString() }}>
              {medicine.name}
            </Link> &nbsp;
            {medicine.category && <span>({medicine.category})&nbsp;</span>}
            {medicine.symptoms.join("、")}
          </li>
        ))}
      </ul>
    </div>
  );
}