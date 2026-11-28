// useState：データを入れておく箱／useEffect：画面が開いたときに自動で通信する道具
import { useState, useEffect } from "react";
// useParams：URL の「:id」の部分（/medicines/1 なら "1"）を読み取る道具
import { useParams } from "react-router";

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
        // 200 以外（404 や 500 など）はエラーにする（404 だけ分けるのは 4-4）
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
        // API が止まっている・返事がおかしい、などのとき
        setError(`薬の情報を取得できませんでした`);
        console.error(error);
      });
  }, [id]);

  return (
    <div>
      {/* エラーのときはメッセージだけ出す */}
      {errorBox && <p>{errorBox}</p>}

      {/* まだ届いていない（エラーでもない）あいだ */}
      {!medicine && !errorBox && <p>読み込み中...</p>}

      {/* 届いたら薬の名前を出す */}
      {medicine && <h2>{medicine.name}</h2>}
    </div>
  );
}
