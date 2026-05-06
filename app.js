document.addEventListener('DOMContentLoaded', () => {
    
    // --- 1. タブ切り替え ---
    const tabs = document.querySelectorAll('.tab');
    const cards = document.querySelectorAll('.card');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            cards.forEach(c => c.classList.remove('active'));
            tab.classList.add('active');
            document.getElementById(tab.dataset.target).classList.add('active');
        });
    });

    // --- 【新機能】ヘルプモーダル（最新の税制に対応した完全版） ---
    const helpTexts = {
        'limit': `
            <strong style="color:var(--primary);">【103万円の壁】</strong><br>
            従来の所得税の壁。これを超えると親の税金が高くなります。<br><br>
            <strong style="color:var(--warning);">【106万円の壁】</strong><br>
            従業員51人以上の企業等で働く場合、ここを超えると社会保険（厚生年金等）への加入義務が生じ、手取りが減る壁です。<br><br>
            <strong style="color:var(--danger);">【130万円の壁】</strong><br>
            全企業共通で、親の社会保険の扶養から外れる「絶対の壁」。自分で国民健康保険などを払う必要があります。<br><br>
            <strong style="color:#8e24aa;">【178万円の壁】</strong><br>
            178万円は控除の合計による目安であり、年収や条件によって控除額が変動するため、すべての人に一律で適用される絶対的なラインではありません。また、この引き上げは2026年・2027年の特例措置として実施されています。※社会保険（106万円・130万円）の基準は変更されていません。`,
        'earned': '給与明細にある「総支給額（交通費を除く）」を入力してください。大まかに入力してから左右の＋－ボタンで微調整できます。',
        'status': '<strong>【1カ所のみ】</strong><br>年末調整で自動的に税金が戻ってきます。<br><br><strong>【掛け持ち・退職済み】</strong><br>会社が調整してくれないため、来年自分で「確定申告」をしないと払いすぎた税金が戻りません。',
        'tax': '1月〜現在までの給与明細に記載されている「所得税（源泉徴収税）」の合計額を入力してください。'
    };

    const helpModal = document.getElementById('helpModal');
    const helpTextEl = document.getElementById('helpText');

    document.querySelectorAll('.help-icon').forEach(icon => {
        icon.addEventListener('click', (e) => {
            helpTextEl.innerHTML = helpTexts[e.target.dataset.help];
            helpModal.classList.add('active');
        });
    });

    // --- 2. シフト逆算機能 ---
    const monthInputsContainer = document.getElementById('monthInputs');
    for (let i = 1; i <= 12; i++) {
        monthInputsContainer.innerHTML += `
            <div class="month-item">
                <label>${i}月</label>
                <div class="spinner-ui">
                    <button type="button" class="spin-btn minus" data-target="month-${i}">－</button>
                    <input type="number" id="month-${i}" class="month-val" value="0" step="100">
                    <button type="button" class="spin-btn plus" data-target="month-${i}">＋</button>
                </div>
            </div>`;
    }

    const updateCurrentTotal = () => {
        let total = 0;
        document.querySelectorAll('.month-val').forEach(input => { total += Number(input.value) || 0; });
        document.getElementById('currentTotalDisplay').innerText = total.toLocaleString();
        return total;
    };

    document.querySelectorAll('.spin-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const targetId = e.target.dataset.target;
            if(!targetId) return;
            const input = document.getElementById(targetId);
            let val = Number(input.value) || 0;
            if (e.target.classList.contains('minus')) val = Math.max(0, val - 100);
            else val += 100;
            input.value = val;
            updateCurrentTotal();
        });
    });
    document.querySelectorAll('.month-val').forEach(input => input.addEventListener('input', updateCurrentTotal));

    const limitBtns = document.querySelectorAll('#limit-options .option-btn');
    limitBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            limitBtns.forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            document.getElementById('limitInput').value = btn.dataset.value;
        });
    });

    document.getElementById('btnCalcShift').addEventListener('click', () => {
        const limit = Number(document.getElementById('limitInput').value);
        const earned = updateCurrentTotal();
        const wage = Number(document.getElementById('wageInput').value);
        const hoursPerDay = Number(document.getElementById('hoursPerDayInput').value);
        if (!wage) return alert('時給を入力してください');

        const remainingAmount = limit - earned;
        const remainingMonths = 13 - (new Date().getMonth() + 1);

        if (remainingAmount <= 0) {
            document.getElementById('resHours').innerText = "0";
            document.getElementById('shiftBreakdown').innerText = "目標額に達しています。";
        } else {
            const monthlyHours = Math.floor((remainingAmount / remainingMonths) / wage);
            document.getElementById('resHours').innerText = monthlyHours;
            if (hoursPerDay > 0) {
                const days = Math.floor(monthlyHours / hoursPerDay);
                document.getElementById('shiftBreakdown').innerHTML = `<br>1回${hoursPerDay}hのシフトなら、月に <strong>約${days}回</strong> 程度入れます。`;
            }
        }
        document.getElementById('shiftRes').style.display = 'block';
    });

    // --- 3. カレンダー機能 ---
    const calendarGrid = document.getElementById('calendarGrid');
    let currentEditDay = null;

    for (let i = 1; i <= 31; i++) {
        const day = document.createElement('div');
        day.className = 'cal-day';
        day.dataset.hours = 0;
        day.innerHTML = `<span class="cal-date">${i}</span><span class="cal-hours">0h</span>`;
        
        day.addEventListener('click', function() {
            if (!this.classList.contains('worked')) {
                const baseHours = Number(document.getElementById('calHours').value) || 0;
                this.dataset.hours = baseHours;
                this.querySelector('.cal-hours').innerText = baseHours + 'h';
                this.classList.add('worked');
                updateCalendarCalc();
            } else {
                currentEditDay = this;
                document.getElementById('timeModalDate').innerText = `${i}日のシフト時間`;
                document.getElementById('dailyTimeInput').value = this.dataset.hours;
                document.getElementById('timeModal').classList.add('active');
            }
        });
        calendarGrid.appendChild(day);
    }

    function updateCalendarCalc() {
        const wage = Number(document.getElementById('calWage').value) || 0;
        let totalHours = 0, days = 0;
        document.querySelectorAll('.cal-day.worked').forEach(day => {
            days++;
            totalHours += Number(day.dataset.hours) || 0;
        });
        document.getElementById('calDays').innerText = days + "日";
        document.getElementById('calIncome').innerText = (totalHours * wage).toLocaleString() + "円";
    }
    document.getElementById('calWage').addEventListener('input', updateCalendarCalc);

    // 時間微調整モーダルの操作
    const timeModal = document.getElementById('timeModal');
    const timeInput = document.getElementById('dailyTimeInput');

    document.getElementById('btnTimeMinus').addEventListener('click', () => {
        timeInput.value = Math.max(0, Number(timeInput.value) - 0.5);
    });
    document.getElementById('btnTimePlus').addEventListener('click', () => {
        timeInput.value = Number(timeInput.value) + 0.5;
    });
    document.getElementById('btnSaveTime').addEventListener('click', () => {
        if (currentEditDay) {
            const val = Number(timeInput.value);
            if(val <= 0) {
                 currentEditDay.classList.remove('worked');
                 currentEditDay.dataset.hours = 0;
            } else {
                 currentEditDay.dataset.hours = val;
                 currentEditDay.querySelector('.cal-hours').innerText = val + 'h';
            }
            updateCalendarCalc();
        }
        timeModal.classList.remove('active');
    });
    document.getElementById('btnDeleteTime').addEventListener('click', () => {
        if (currentEditDay) {
            currentEditDay.classList.remove('worked');
            currentEditDay.dataset.hours = 0;
            updateCalendarCalc();
        }
        timeModal.classList.remove('active');
    });

    window.addEventListener('click', (e) => { 
        if (e.target === helpModal) helpModal.classList.remove('active'); 
        if (e.target === timeModal) timeModal.classList.remove('active'); 
    });
    document.querySelectorAll('.close-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            helpModal.classList.remove('active');
            timeModal.classList.remove('active');
        });
    });

    // --- 【新機能】AI-OCRモックアラート ---
    document.getElementById('btnOcrMock').addEventListener('click', () => {
        alert('【次期アップデート予定】\nGemini apiの画像認識を活用し、スマホで撮影したシフト表の画像から自動でカレンダーに勤務時間を反映させる機能を実装予定です。');
    });
    
    document.getElementById('btnOcrTaxMock').addEventListener('click', () => {
        alert('【次期アップデート予定】\n複数の給与明細をカメラで連続撮影するだけで、AIが各月の「所得税」を自動で読み取り、合計額を瞬時に計算する機能を実装予定です。月によって引かれる税額が違う問題もこれで解決します。');
    });

    // --- 4. 税金・ボーナス診断機能（合計額対応版） ---
    let taxStatus = 'single';
    const statusBtns = document.querySelectorAll('#status-options .option-btn');
    statusBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            statusBtns.forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            taxStatus = btn.dataset.status;
        });
    });

    document.getElementById('btnCalcTax').addEventListener('click', () => {
        // 平均×月数ではなく、合計額をそのまま取得する
        const taxTotal = Number(document.getElementById('taxTotalInput').value);
        const resArea = document.getElementById('taxRes');
        if (!taxTotal) return alert('今年引かれた所得税の合計額を入力してください');
        
        document.getElementById('taxVal').innerText = taxTotal.toLocaleString() + "円";
        if (taxStatus === 'single') {
            resArea.className = 'result-area bg-blue';
            document.getElementById('taxStatusLabel').innerText = "🎉 冬のプチボーナス確定！";
            document.getElementById('taxDesc').innerHTML = "あなたは年末調整の対象です。12月または1月の給与と一緒に自動で払い戻されます。";
            document.getElementById('taxVal').style.color = 'var(--primary)';
        } else {
            resArea.className = 'result-area bg-green';
            document.getElementById('taxStatusLabel').innerText = "⚠️ 確定申告で取り戻せる還付金";
            document.getElementById('taxDesc').innerHTML = "自分で<strong>確定申告（還付申告）</strong>をしないと戻ってきません。来年スマホで申告しましょう。";
            document.getElementById('taxVal').style.color = 'var(--success)';
        }
        resArea.style.display = 'block';
    });

    // --- 5. AI相談室 (Gemini 2.5 Flash) ---
    async function callGemini(promptText) {
        const apiKey = document.getElementById('apiKey').value.trim();
        if (!apiKey) { alert('APIキーを入力してください'); return null; }

        const apiUrl = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + apiKey;
        const resp = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: promptText }] }] })
        });

        if (!resp.ok) {
            const errText = await resp.text();
            throw new Error(`${resp.status}エラー: ${errText}`);
        }
        const data = await resp.json();
        return data.candidates[0].content.parts[0].text;
    }

    document.getElementById('btnSendAi').addEventListener('click', async () => {
        const input = document.getElementById('chatInput');
        const chatBox = document.getElementById('chatBox');
        if (!input.value) return;

        const userMsg = input.value;
        chatBox.innerHTML += `<div class="msg user">${userMsg}</div>`;
        input.value = "";
        chatBox.scrollTop = chatBox.scrollHeight;

        const aiId = "ai-" + Date.now();
        chatBox.innerHTML += `<div class="msg ai" id="${aiId}">AIが思考中...</div>`;
        chatBox.scrollTop = chatBox.scrollHeight;

        try {
            const prompt = `あなたは学生の税金とシフト管理の専門家です。簡潔に回答してください。\n質問：${userMsg}`;
            const answer = await callGemini(prompt);
            if(answer) document.getElementById(aiId).innerText = answer;
        } catch (e) {
            document.getElementById(aiId).innerHTML = `<span style="color:#d32f2f;">【通信エラー】${e.message}</span>`;
        }
        chatBox.scrollTop = chatBox.scrollHeight;
    });

    document.getElementById('btnAutoReport').addEventListener('click', async () => {
        const chatBox = document.getElementById('chatBox');
        const limit = document.getElementById('limitInput').value;
        const earned = updateCurrentTotal();
        const wage = document.getElementById('wageInput').value || '未入力';
        const workStyle = (taxStatus === 'single') ? '1カ所のみ' : '掛け持ち・退職済み';

        chatBox.innerHTML += `<div class="msg user">現在の入力状況から、今後のシフトと税金に関するアドバイスをレポートしてください。</div>`;
        const aiId = "ai-" + Date.now();
        chatBox.innerHTML += `<div class="msg ai" id="${aiId}">入力データを分析し、レポートを作成中...</div>`;
        chatBox.scrollTop = chatBox.scrollHeight;

        try {
            const prompt = `あなたはプロのコンサルタントです。以下の学生の現在の状況を分析し、年末に向けてのシフトの入れ方と、税金に関する注意点を優しいトーンでアドバイスしてください。
            【現在の状況】
            - 今年の目標年収: ${limit}円
            - 現在までの累計収入: ${earned}円
            - 時給: ${wage}円
            - 働き方: ${workStyle}`;

            const answer = await callGemini(prompt);
            if(answer) document.getElementById(aiId).innerText = answer;
        } catch (e) {
            document.getElementById(aiId).innerHTML = `<span style="color:#d32f2f;">【通信エラー】${e.message}</span>`;
        }
        chatBox.scrollTop = chatBox.scrollHeight;
    });
});