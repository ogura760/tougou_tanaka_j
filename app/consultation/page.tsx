// directory: app/consultation/page.tsx
"use client";

import React, { useState, useEffect } from 'react';
import { 
  CONSULTATION_QUESTIONS, 
  getSuggestions, 
  SUGGESTION_MASTER 
} from './consultation-logic';

// 保存用キーの定数化
const STORAGE_KEY = 'consultation_form_draft_v4';

/**
 * ConsultationPage: ステップ形式の相談フォーム
 * 詳細記入ステップ（Step 6）にて、これまでの選択内容とテーマ提案を表示します。
 */
export default function ConsultationPage() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string>('');
  const [isInitialized, setIsInitialized] = useState(false);
  const [isPc, setIsPc] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // 初期データ構造
  const initialFormData = {
    q1_id: 0,
    q2_id: 0,
    q3_id: 0,
    selected_suggestion_id: 0, 
    needs_reply: false,
    email: '',
    message: ''
  };

  const [formData, setFormData] = useState(initialFormData);

  // 1. マウント時に localStorage から復元
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const { savedStep, savedData } = JSON.parse(saved);
        setStep(savedStep || 1);
        setFormData(savedData);
      } catch (e) {
        console.error("Failed to restore draft:", e);
      }
    }
    setIsInitialized(true);
  }, []);

  // 2. 自動保存
  useEffect(() => {
    if (isInitialized && step < 7) {
      const draft = { savedStep: step, savedData: formData };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    }
  }, [formData, step, isInitialized]);

  // --- 追加：ここから ---
    // 1. フォームの最外枠の div に ref をつける準備
  const contentRef = React.useRef<HTMLDivElement>(null);

  const sendHeightToParent = () => {
    if (contentRef.current) {
      // フォームの実体がある要素の高さを直接取得
      const height = contentRef.current.offsetHeight;
      // ヘッダーや余白分として少し余裕（+60px程度）を持たせて送信
      window.parent.postMessage({ type: 'SET_HEIGHT', height: height + 80 }, '*');
    }
  };

  useEffect(() => {
    // ステップ切り替え時、DOMの更新を待ってから計測
    const timer = setTimeout(sendHeightToParent, 100);
    return () => clearTimeout(timer);
  }, [step, formData]); // formDataの変化も監視して、エラーメッセージ等での高さ変化に対応
    // --- 追加：ここまで ---

  const progressPercent = Math.round((step / 6) * 100);

  const handleReset = () => {
    if (confirm("入力内容をすべて消去して、最初からやり直しますか？")) {
      localStorage.removeItem(STORAGE_KEY);
      setFormData(initialFormData);
      setStep(1);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const nextStep = () => setStep(prev => prev + 1);
  const prevStep = () => setStep(prev => prev - 1);

  const handleNextWithValidation = () => {
    if (step === 4) {
      if (!formData.message || formData.message.trim() === '') {
        setErrorMessage('⚠️ 相談内容が入力されていません。');
        // 高さが変わるので親に通知
        setTimeout(sendHeightToParent, 100);
        return;
      }
    }
    setErrorMessage(''); // エラーをクリア
    nextStep();
  };


  const handleSubmit = async () => {

    setLoading(true);
    setStatus('送信中...');

    const payload = {
    target_type: CONSULTATION_QUESTIONS.q1.options.find(o => o.id === formData.q1_id)?.text,
    place_type: CONSULTATION_QUESTIONS.q2.options.find(o => o.id === formData.q2_id)?.text,
    content_type: CONSULTATION_QUESTIONS.q3.options.find(o => o.id === formData.q3_id)?.text,
    // IDが0（未選択）の場合は「未選択」として送る
    suggestion_topic: formData.selected_suggestion_id === 0 
      ? "未選択" 
      : SUGGESTION_MASTER[formData.selected_suggestion_id],
    needs_reply: formData.needs_reply,
    email: formData.email,
    message: formData.message
  };

    try {
      const response = await fetch('/api/consultations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (response.ok) {
        setStatus(`✅ 送信完了: ありがとうございました。`);
        localStorage.removeItem(STORAGE_KEY);
        setStep(8);
        window.parent.postMessage('CONSULTATION_SUBMITTED', '*');
      } else {
        const result = await response.json();
        setStatus(`❌ エラー: ${result.error}`);
      }
    } catch (error) {
      setStatus('❌ 通信エラーが発生しました。');
    } finally {
      setLoading(false);
    }
  };


  const questionbuttonStyle: React.CSSProperties = {
  width: "100%",
  border: "3px solid #ffffff",
  borderRadius: "20px",
  backgroundColor: "#d4e6f7",
  cursor: "pointer",
  boxSizing: "border-box",

  ...(isPc
    ? {
        aspectRatio: "1 / 1",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "19px",
        padding: "10px",
      }
    : {
        padding: "15px",
        fontSize: "15px",
      }),
};

const buttonStyle: React.CSSProperties = {
  width: "100%",
  padding: "15px",
  border: "1px solid #ddd",
  borderRadius: "12px",
  backgroundColor: "#fff",
  cursor: "pointer",
  boxSizing: "border-box",
  transition: "all 0.2s ease", // ホバー時の変化を滑らかにする

  // PC時の個別指定
  ...(isPc
    ? {
        fontSize: "19px",      // 少し文字を大きく
        padding: "18px 20px",  // 余白を広げて押しやすく
      }
    : {
        fontSize: "15px",      // スマホは元のサイズ
        padding: "15px",
      }),
};

  const gridStyle: React.CSSProperties = {
    display: "grid",
    fontSize: '20px',
    // PC時の幅を 220px から 280px 程度に広げると、ボタンが大きく、見やすくなります
    gridTemplateColumns: isPc ? "repeat(2, 250px)" : "1fr",
    justifyContent: "center",
    gap: "24px", // 隙間も少し広げるとゆとりが出ます
  };

const necessarygridStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: isPc ? "repeat(2,180px)" : "1fr",
  justifyContent: "center",
  gap: "20px",
};

  useEffect(() => {
    const handleResize = () => {
      setIsPc(window.innerWidth >= 600); // ← ここを1024→768に
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, 
  []);

  if (!isInitialized) return null;

  return (
  <div
    ref={contentRef}
    style={{
      position: 'relative',
      padding: '20px',
      width: '100%',
      maxWidth: '800px',
      margin: '0 auto',
      fontFamily: 'M PLUS Rounded 1c, sans-serif',
      boxSizing: 'border-box',
      minHeight: 'auto',
      overflow: 'visible'
      
    }}
  >
    {/* 背景イラストレイヤー */}
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundImage: 'url("/assets/ご相談ポスト背景1.jpg")',
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'center',
        backgroundSize: 'cover',
        opacity: 0.4,
        zIndex: 0,
        pointerEvents: 'none'
      }}
    />

    {/* フォーム本体 */}
    <div style={{ position: 'relative', zIndex: 1 }}>

      {step <= 7 && (
        <div style={{ marginBottom: '30px', fontSize: '14.2px', fontWeight: 'bold', color: '#666' }}>
          進捗: {step} / 5
          <div style={{ width: '100%', height: '6px', background: '#FCFDFE', marginTop: '8px', borderRadius: '3px', overflow: 'hidden' }}>
            <div style={{ width: `${(step / 5) * 100}%`, height: '100%', background: '#4a86c5', transition: '0.3s ease-in-out' }}></div>
          </div>
        </div>
      )}

      <div style={{ minHeight: '400px' }}>
        {step === 1 && (
          <div>
            <h2 style={titleStyle}>{CONSULTATION_QUESTIONS.q1.title}</h2>
            <div style={gridStyle}>
              {CONSULTATION_QUESTIONS.q1.options.map((opt) => (
                <button key={opt.id} onClick={() => { setFormData({ ...formData, q1_id: opt.id }); nextStep(); }} style={questionbuttonStyle}>{opt.text}</button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <h2 style={titleStyle}>{CONSULTATION_QUESTIONS.q2.title}</h2>
            <div style={gridStyle}>
              {CONSULTATION_QUESTIONS.q2.options.map(opt => (
                <button key={opt.id} onClick={() => { setFormData({...formData, q2_id: opt.id}); nextStep(); }} style={questionbuttonStyle}>{opt.text}</button>
              ))}
            </div>
            <button onClick={prevStep} style={backLinkStyle}>戻る</button>
          </div>
        )}

        {step === 3 && (
          <div>
            <h2 style={titleStyle}>{CONSULTATION_QUESTIONS.q3.title}</h2>
            <div style={gridStyle}>
              {CONSULTATION_QUESTIONS.q3.options.map(opt => (
                <button key={opt.id} onClick={() => { setFormData({...formData, q3_id: opt.id}); nextStep(); }} style={questionbuttonStyle}>{opt.text}</button>
              ))}
            </div>
            <button onClick={prevStep} style={backLinkStyle}>戻る</button>
          </div>
        )}

        {/* Step 4: 詳細記入 */}
        {step === 4 && (
          <div>
            <h2 style={titleStyle}>詳細をご記入ください</h2>
            
            {/* これまで選択した内容のサマリーを表示 */}
            <div style={{ marginBottom: '25px', padding: '20px', background: '#ffffff', borderRadius: '12px', fontSize: isPc ? '18px' : '15px', border: '2px solid #e2e8f0', lineHeight: '1.6' }}>
              <div style={{ color: '#4a5568', fontWeight: 'bold', marginBottom: '10px', borderBottom: '1px solid #e2e8f0', paddingBottom: '5px' }}>選択内容の確認</div>
              <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '4px' }}>
                <span style={{ color: '#718096' }}>相談時期:</span>
                <strong>{CONSULTATION_QUESTIONS.q1.options.find(o => o.id === formData.q1_id)?.text}</strong>
                <span style={{ color: '#718096' }}>目的:</span>
                <strong>{CONSULTATION_QUESTIONS.q2.options.find(o => o.id === formData.q2_id)?.text}</strong>
                <span style={{ color: '#718096' }}>関係箇所:</span>
                <strong>{CONSULTATION_QUESTIONS.q3.options.find(o => o.id === formData.q3_id)?.text}</strong>
              </div>
            </div>

            {/* テーマ提案セクション */}
            <div style={{ marginBottom: '25px' }}>
              <p style={{ fontSize: isPc ? '16px' : '15px', marginBottom: '10px', fontWeight: 'bold', color: '#4a5568' }}>
                Q. ご相談の内容に近いテーマを選択してください
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '10px' }}>
                {getSuggestions(formData.q1_id, formData.q2_id, formData.q3_id).map((text) => {
                  const masterId = Number(Object.keys(SUGGESTION_MASTER).find(key => SUGGESTION_MASTER[Number(key)] === text));
                  const isSelected = formData.selected_suggestion_id === masterId;
                  return (
                    <button
                      key={text}
                      onClick={() => {
                        const newSelectedId = isSelected ? 0 : masterId;

                        setFormData({
                          ...formData,
                          selected_suggestion_id: newSelectedId,
                          message: newSelectedId === 0 ? '' : text
                        });
                      }}
                      style={{
                        ...buttonStyle,
                        fontSize: isPc ? '16px' : '14.5px',
                        textAlign: 'left',
                        padding: '15px',
                        borderColor: isSelected ? '#2d3748' : '#ddd',
                        backgroundColor: isSelected ? '#edf2f7' : '#fff',
                        boxShadow: isSelected ? '0 0 0 1px #2d3748' : 'none'
                      }}
                      >
                      {isSelected ? '✅ ' : ''}{text}
                    </button>
                  );
                })}
                {/* <button 
                  onClick={() => setFormData({...formData, selected_suggestion_id: -1})}
                  style={{
                    ...buttonStyle,
                    fontSize: '14px',
                    textAlign: 'left',
                    padding: '15px',
                    backgroundColor: formData.selected_suggestion_id === -1 ? '#edf2f7' : '#f8f9fa',
                    borderColor: formData.selected_suggestion_id === -1 ? '#2d3748' : '#ddd'
                  }}
                >
                  {formData.selected_suggestion_id === -1 ? '✅ ' : ''}どれも当てはまらない
                </button> */}
              </div>
            </div>

            <div
            style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '10px'
            }}
            >
            <p
              style={{
              fontSize: isPc ? '16px' : '15px',
              fontWeight: 'bold',
              color: '#4a5568',
              margin: 0
              }}
              >
              Q. 具体的な内容をご記入ください
            </p>
              

              {formData.message && (
                <button
                  type="button"
                  onClick={() =>
                    setFormData({
                      ...formData,
                      message: '',
                    })
                  }
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#e53e3e',
                    fontSize: isPc ? '15px' : '14px',
                    cursor: 'pointer',
                    textDecoration: 'underline'
                  }}
                >
                  入力を削除
                </button>
              )}
            </div>
            <textarea 
                name="message" 
                value={formData.message} 
                onChange={(e) => {
                  handleChange(e);
                  if (e.target.value.trim() !== '') setErrorMessage(''); // 入力されたらエラーを消す
                }} 
                placeholder="状況や背景など自由にご記入ください" 
                style={{
                  ...inputStyle, 
                  height: '180px',
                  borderColor: errorMessage ? '#e53e3e' : '#e2e8f0' // エラー時に枠を赤くする
                }} 
              />
            
            <button 
              onClick={handleNextWithValidation}
              disabled={loading} 
              style={{...nextButtonStyle, opacity: loading ? 0.7 : 1}}
            >
              入力内容を確認する
            </button>

            {/* ボタンのすぐ下にエラーメッセージを表示 */}
            {errorMessage && (
              <div style={{ 
                color: '#e53e3e', 
                fontSize: isPc ? '16px' : '15px', 
                fontWeight: 'bold', 
                textAlign: 'center', 
                marginTop: '12px', // ボタンとの間隔
                padding: '8px',
                backgroundColor: '#fff5f5', // 薄い赤背景で目立たせる
                borderRadius: '8px'
              }}>
                {errorMessage}
              </div>
            )}

            <button onClick={() => formData.needs_reply ? setStep(5) : setStep(3)} style={backLinkStyle}>戻る</button>
          </div>
        )}

        {/* --- Step 7: 送信内容確認 --- */}
        {step === 5 && (
          <div>
            <h2 style={titleStyle}>送信内容の確認</h2>
            <div style={{ 
              background: '#fff', 
              padding: '20px', 
              borderRadius: '12px', 
              border: '2px solid #e2e8f0',
              marginBottom: '20px' 
            }}>
              <div style={confirmRowStyle}>
                <span style={confirmLabelStyle}>選択したテーマ:</span>
                <div style={confirmValueStyle}>
                  {formData.selected_suggestion_id !== 0 
                    ? SUGGESTION_MASTER[formData.selected_suggestion_id] 
                    : "（未選択）"}
                </div>
              </div>

              <div style={confirmRowStyle}>
                <span style={confirmLabelStyle}>入力内容:</span>
                <div style={{ ...confirmValueStyle, whiteSpace: 'pre-wrap' }}>
                  {formData.message}
                </div>
              </div>
            </div>

            <button 
              onClick={handleSubmit} 
              disabled={loading} 
              style={nextButtonStyle}
            >
              {loading ? '送信中...' : 'この内容で送信する'}
            </button>
            <button onClick={prevStep} style={backLinkStyle}>修正する</button>
          </div>
        )}

        {step === 6 && (
          <div style={{ textAlign: 'center', padding: '40px 20px' }}>
            <h2 style={{ marginBottom: '30px' }}>{status}</h2>
            <button onClick={() => window.parent.postMessage('CONSULTATION_SUBMITTED', '*')} style={{...nextButtonStyle, background: '#4a5568', maxWidth: '300px', margin: '0 auto'}}>ウィンドウを閉じる</button>
          </div>
        )}
      </div>
      
      {step <= 4 && (
        <div style={{ marginTop: '20px', textAlign: 'center', borderTop: '1px solid #eee', paddingTop: '10px' }}>
          {step > 1 && (
            <button onClick={handleReset} style={resetButtonStyle}>最初からやり直す</button>
          )}
          <p style={{ fontSize: '12px', color: '#a0aec0', margin: 0 }}>※入力内容は自動保存されています。</p>
        </div>
      )}
    </div>
    </div>
  );
}

// スタイル定義
const titleStyle: React.CSSProperties = { fontSize: '1.72rem', marginBottom: '1.5rem', fontWeight: 'bold', color: '#1b212b' };
const nextButtonStyle: React.CSSProperties = { width: '100%', padding: '18px', marginTop: '15px', backgroundColor: '#4378b1', color: 'white', border: 'none', borderRadius: '12px', cursor: 'pointer', fontSize: '16px', fontWeight: 'bold' };
const inputStyle: React.CSSProperties = { width: '100%', padding: '15px', fontSize: '16px', borderRadius: '12px', border: '2px solid #e2e8f0', marginTop: '10px', boxSizing: 'border-box', outline: 'none' };
const backLinkStyle: React.CSSProperties = { marginTop: '25px', display: 'block', background: 'none', border: 'none', color: '#888', cursor: 'pointer', textDecoration: 'underline', textAlign: 'center', width: '100%' ,fontWeight:'bold',fontSize: '17px'};
const resetButtonStyle: React.CSSProperties = { background: 'none', border: 'none', color: '#e53e3e', cursor: 'pointer', fontSize: '17px', textDecoration: 'underline', marginBottom: '10px'};
const confirmRowStyle: React.CSSProperties = { marginBottom: '15px', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px' };
const confirmLabelStyle: React.CSSProperties = { display: 'block', color: '#718096', fontSize: '14px', marginBottom: '5px', fontWeight: 'bold' };
const confirmValueStyle: React.CSSProperties = { color: '#2d3748', fontSize: '15px', fontWeight: '600' };
