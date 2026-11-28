// useState：データを入れておく箱／useEffect：画面が開いたときに自動で通信する道具
import { useState, useEffect } from "react";
// useParams：URL の「:id」の部分（/medicines/1 なら "1"）を読み取る道具
// Link：押すと別の画面へ移る「押せる文字」（ここでは一覧に戻るために使う）
import { useParams, Link } from "react-router";

// API から届く薬1件の形（4-2 では名前だけ使う。成分などは 4-5 で足す）
type MedicineDetailData = {
  id: number;
  name: string;
};

// 薬1つの詳細を出す画面
export default function MedicineDetail() {
  // URL の背番号を読み取る（文字の "1" で届く）
  const { id } = useParams();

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
      <Link to="/">← 一覧に戻る</Link>

      {/* エラーのときはメッセージだけ出す */}
      {errorBox && <p>{errorBox}</p>}

      {/* まだ届いていない（エラーでもない）あいだ */}
      {!medicine && !errorBox && <p>読み込み中...</p>}

      {/* 届いたら薬の名前を出す */}
      {medicine && <h2>{medicine.name}</h2>}
    </div>
  );
}
