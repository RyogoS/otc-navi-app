// useState：データを入れておく箱／useEffect：画面が開いたときに自動で通信する道具
import { useState, useEffect } from "react";
// useParams：URL の「:id」の部分（/medicines/1 なら "1"）を読み取る道具
// Link：押すと別の画面へ移る「押せる文字」（ここでは一覧に戻るために使う）
// useLocation：今いる場所の情報。一覧から渡された「見えないメモ」（state）もここに入っている
import { useParams, Link, useLocation } from "react-router";

// 成分1つ分（中間テーブル medicine_ingredients の1行 → その行が指す成分）
type MedicineIngredient = {
  amount: string | null; // 1回分の量（まだ入っていない薬が多いので null のこともある）
  ingredients: {
    name: string;               // 成分名（例："アスピリン"）
    role: string | null;        // 役割（例："解熱・鎮痛・抗炎症"）
    description: string | null; // ひとこと説明
  } | null; // 成分の表が読めないとき（RLS など）は null になる
};

// API から届く薬1件の形
// 薬によってはまだ入っていない項目があるので、名前と症状以外は null もありにしておく
type MedicineDetailData = {
  id: number;
  name: string;
  category: string | null;
  symptoms: string[];
  precautions: string | null;         // 使用上の注意
  contraindications: string | null;   // 使ってはいけない人
  dosage_instructions: string | null; // 用法・用量
  pregnancy_safe: boolean | null;     // 妊娠中に使えるか
  min_age: number | null;             // 何歳から使えるか
  risk_class: string | null;          // リスク区分（例："指定第2類"）
  medicine_ingredients: MedicineIngredient[];
};

// 長い文を「。」ごとに1行ずつ出す部品（用法・用量、使用上の注意、使ってはいけない人で使う）
function SentenceLines({ text }: { text: string | null }) {
  // 入っていない項目は「情報なし」と出す
  if (text === null) {
    return <>情報なし</>;
  }

  // ↓ 自分で書いた: 「。」で切って文の配列にし、最後の「。」のうしろにできる空の文 "" を取りのぞく
  const sentences: string[] = text.split("。").filter((sentence) => sentence !== "");

  return (
    <>
      {sentences.map((sentence, index) => (
        <div key={index}>{sentence}</div>
      ))}
    </>
  );
}

// 薬1つの詳細を出す画面
export default function MedicineDetail() {
  // URL の背番号を読み取る（文字の "1" で届く）
  const { id } = useParams();

  // 一覧から持ってきたメモ（例："symptom=頭痛"）を読む
  // 詳細の URL を直接開いたときはメモがない（state が null）ので、"" にしておく
  const location = useLocation();
  const listSearch: string = location.state?.listSearch ?? "";
  // メモがあれば「/?symptom=頭痛」に、なければ「/」に戻る
  const backTo = listSearch ? `/?${listSearch}` : "/";

  // 届いた薬1件を入れる箱（最初はまだ何もないので null）
  const [medicine, setMedicine] = useState<MedicineDetailData | null>(null);

  // 通信がうまくいかなかったときのメッセージを入れる箱
  const [errorBox, setError] = useState<string>("");

  // URL の背番号（id）が変わるたびに、API（3000番の部屋）へ薬1件を聞きに行く
  useEffect(() => {
    fetch(`http://localhost:3000/medicines/${id}`)
      .then((response) => {
        // 404 は「その番号の薬がない」、400 は「番号になっていない（/medicines/abc など）」。
        // どちらも何回試しても直らないので、通信の失敗とは分けて「見つからない」の目印をつける
        if (response.status === 404 || response.status === 400) {
          throw new Error("NOT_FOUND");
        }
        // それ以外の 200 以外（500 など）は、うまく取れなかったエラー
        if (!response.ok) {
          throw new Error(`薬の情報を取得できませんでした`);
        }
        return response.json();
      })
      .then((data: MedicineDetailData) => {
        setMedicine(data);
        setError("");
      })
      .catch((error) => {
        if (error.message === "NOT_FOUND") {
          // 薬がない → もう一度試しても同じなので、一覧に戻ってもらう
          setError("この薬は見つかりませんでした");
        } else {
          // API が止まっている・500 など → 時間をおけば直るかもしれない
          setError("薬の情報を取得できませんでした。時間をおいて、もう一度お試しください");
        }
        console.error(error);
      });
  }, [id]);

  return (
    <div>
      {/* どの状態でも一覧に戻れるようにする（薬が見つからなかったときの戻り道にもなる） */}
      <Link to={backTo}>← 一覧に戻る</Link>

      {/* エラーのときはメッセージだけ出す */}
      {errorBox && <p>{errorBox}</p>}

      {/* まだ届いていない（エラーでもない）あいだ */}
      {!medicine && !errorBox && <p>読み込み中...</p>}

      {/* 届いたら詳細を出す */}
      {medicine && (
        <>
          <h2>{medicine.name}</h2>

          {/* 基本の情報：入っていない項目は「情報なし」と出す（空欄にすると、読み忘れか「ない」のか分からないため） */}
          <table className="medicine-detail-table">
            <tbody>
              <tr><th>分類</th><td>{medicine.category ?? "情報なし"}</td></tr>
              <tr><th>リスク区分</th><td>{medicine.risk_class ?? "情報なし"}</td></tr>
              <tr><th>効く症状</th><td>{medicine.symptoms.join("、")}</td></tr>
              <tr><th>用法・用量</th><td><SentenceLines text={medicine.dosage_instructions} /></td></tr>
              <tr><th>使える年齢</th><td>{medicine.min_age !== null ? `${medicine.min_age}歳以上` : "情報なし"}</td></tr>
              {/* 文言を添付文書で確かめるまでは、true / false が入っていても「情報なし」と出す */}
              <tr><th>妊娠中</th><td>情報なし</td></tr>
              <tr><th>使用上の注意</th><td><SentenceLines text={medicine.precautions} /></td></tr>
              <tr><th>使ってはいけない人</th><td><SentenceLines text={medicine.contraindications} /></td></tr>
            </tbody>
          </table>

          <h3>成分</h3>
          {/* 成分が1つもないときは、空のリストではなく文で知らせる */}
          {medicine.medicine_ingredients.length === 0 && <p>成分の情報はまだありません</p>}
          <ul>
            {medicine.medicine_ingredients.map((item, index) => (
              <li key={index}>
                {/* ?. は「左が null なら、そこで止めて null にする」。成分の表が読めないときに画面が壊れないようにする */}
                <strong>{item.ingredients?.name ?? "（成分名なし）"}</strong>
                {item.amount && <span>　{item.amount}</span>}
                {item.ingredients?.role && <span>　［{item.ingredients.role}］</span>}
                {item.ingredients?.description && <div>{item.ingredients.description}</div>}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
