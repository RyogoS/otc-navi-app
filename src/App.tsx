import './App.css'
// Routes：URL ごとの「行き先の一覧表」／Route：一覧表の1行（この URL ならこの画面）
import { Routes, Route } from 'react-router'
import MedicineList from './components/MedicineList.tsx'
import MedicineDetail from './components/MedicineDetail.tsx'

function App() {

  return(
    <>
      <section id="center">
        <div>
          {/* 見出しと注意書きは、どの URL でも出す（Routes の外に置く） */}
          <h1>OTC医薬品</h1>
          <small>⚠️ 本アプリはプログラミング学習用に作成したものです。<br />
            情報が最新・正確とは限りません。<br />
            実際に薬を選ぶ・使うときは、医師・薬剤師・登録販売者に相談してください。
          </small>

          {/* ここから下だけが、URL によって入れかわる */}
          <Routes>
            {/* "/" なら一覧 */}
            <Route path="/" element={<MedicineList />} />
            {/* "/medicines/1" のような URL なら詳細（:id の部分には背番号が入る） */}
            <Route path="/medicines/:id" element={<MedicineDetail />} />
          </Routes>
        </div>
      </section>
    </>
  )
}

export default App
