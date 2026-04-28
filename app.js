document.addEventListener('DOMContentLoaded', () => {
    
    // --- 1. タブ制御 ---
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

    // --- 2. ヘルプモーダル（2026年 178万円の壁 完全解説） ---
    const helpTexts = {
        'limit': `
            <strong style="color:var(--primary);">【2026-27年 新・所得税の壁：178万円】</strong><br>
            2026年度の改正で103万円から引き上げられました。ここまで本人の所得税はかかりません。<br><br>
            <strong style="color:var(--danger);">【社保の壁（★要注意）：106万・130万】</strong><br>
            所得税の壁が上がっても、<strong>社会保険のルールは変わっていません。</strong>106万（大企業）や130万（共通）を超えると親の扶養から外れ、自分で高い保険料を払う必要があります。178万を狙う前にここを確認しましょう。`,
        'earned': '「交通費を除く総支給額」を入力してください。左右の＋－ボタンで100円単位の微調整が可能です。',
        'status': '1カ所なら年末調整で自動還付。掛け持ちなら確定申告をしないと税金は戻りません。',
        'tax': '給与明細にある「所得税」の合計額を入力してください。'
    };

    const helpModal = document.getElementById('helpModal');
    const helpTextEl = document.getElementById('helpText');
    document.querySelectorAll('.help-icon').forEach(icon => {
        icon.addEventListener('click', (e) => {
            helpTextEl.innerHTML = helpTexts[e.target.dataset.help];
            helpModal.classList.add('active');
        });
    });

    // --- 3. 100円スピナー付き月入力生成 ---
    const monthInputs = document.getElementById('monthInputs');
    for (let i = 1; i <= 12; i++) {
        monthInputs.innerHTML += `
            <div class="month-item">
                <label>${i}月</label>
                <div class="spinner-ui">
                    <button type="button" class="spin-btn minus" data-target="m-${i}">－</button>
                    <input type="number" id="m-${i}" class="month-val" value="0" step="100">
                    <button type="button" class="spin-btn plus" data-target="m-${i}">＋</button>
                </div>
            </div>`;
    }

    const getTotal = () => {
        let total = 0;
        document.querySelectorAll('.month-val').forEach(input => total += Number(input.value) || 0);
        document.getElementById('currentTotalDisplay').innerText = total.toLocaleString();
        return total;
    };

    document.querySelectorAll('.spin-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const input = document.getElementById(e.target.dataset.target);
            let val = Number(input.value) || 0;
            input.value = e.target.classList.contains('minus') ? Math.max(0, val - 100) : val + 100;
            getTotal();
        });
    });
    document.querySelectorAll('.month-val').forEach(input => input.addEventListener('input', getTotal));

    // --- 4. シフト計算ロジック ---
    document.querySelectorAll('#limit-options .option-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#limit-options .option-btn').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            document.getElementById('limitInput').value = btn.dataset.value;
        });
    });

    document.getElementById('btnCalcShift').addEventListener('click', () => {
        const limit = Number(document.getElementById('limitInput').value);
        const earned = getTotal();
        const wage = Number(document.getElementById('wageInput').value);
        const hoursPerShift = Number(document.getElementById('hoursPerDayInput').value);
        if (!wage) return alert('時給を入力してください');

        const remaining = limit - earned;
        const restMonths = 13 - (new Date().getMonth() + 1);
        
        if (remaining <= 0) {
            document.getElementById('resHours').innerText = "0";
            document.getElementById('shiftBreakdown').innerText = "目標額に到達済みです。";
        } else {
            const monthlyHours = Math.floor((remaining / restMonths) / wage);
            document.getElementById('resHours').innerText = monthlyHours;
            if (hoursPerShift > 0) {
                const shifts = Math.floor(monthlyHours / hoursPerShift);
                document.getElementById('shiftBreakdown').innerHTML = `<br>1回${hoursPerShift}hなら、月に <strong>約${shifts}回</strong> 入れます。`;
            }
        }
        document.getElementById('shiftRes').style.display = 'block';
    });

    // --- 5. カレンダー個別調整ロジック ---
    const grid = document.getElementById('calendarGrid');
    let editingDay = null;
    for (let i = 1; i <= 31; i++) {
        const day = document.createElement('div');
        day.className = 'cal-day';
        day.dataset.h = 0;
        day.innerHTML = `<span class="cal-date">${i}</span><span class="cal-hours">0h</span>`;
        day.addEventListener('click', function() {
            if (!this.classList.contains('worked')) {
                const base = Number(document.getElementById('calHours').value) || 0;
                this.dataset.h = base;
                this.querySelector('.cal-hours').innerText = base + 'h';
                this.classList.add('worked');
            } else {
                editingDay = this;
                document.getElementById('timeModalDate').innerText = `${i}日の勤務時間`;
                document.getElementById('dailyTimeInput').value = this.dataset.h;
                document.getElementById('timeModal').classList.add('active');
            }
            updateCal();
        });
        grid.appendChild(day);
    }

    const updateCal = () => {
        const wage = Number(document.getElementById('calWage').value) || 0;
        let totalH = 0, count = 0;
        document.querySelectorAll('.cal-day.worked').forEach(d => {
            count++;
            totalH += Number(d.dataset.h);
        });
        document.getElementById('calDays').innerText = count + "日";
        document.getElementById('calIncome').innerText = (totalH * wage).toLocaleString() + "円";
    };

    document.getElementById('btnSaveTime').addEventListener('click', () => {
        const h = Number(document.getElementById('dailyTimeInput').value);
        if (h <= 0) editingDay.classList.remove('worked');
        editingDay.dataset.h = h;
        editingDay.querySelector('.cal-hours').innerText = h + 'h';
        updateCal();
        document.getElementById('timeModal').classList.remove('active');
    });

    document.getElementById('btnDeleteTime').addEventListener('click', () => {
        editingDay.classList.remove('worked');
        editingDay.dataset.h = 0;
        updateCal();
        document.getElementById('timeModal').classList.remove('active');
    });

    // --- 6. AI 相談室 (Gemini 2.5 Flash / 2026年コンテキスト) ---
    async function askAI(prompt) {
        const key = document.getElementById('apiKey').value;
        if (!key) return alert('APIキーを入力してください');
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${key}`;
        const resp = await fetch(url, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        });
        const data = await resp.json();
        return data.candidates[0].content.parts[0].text;
    }

    document.getElementById('btnAutoReport').addEventListener('click', async () => {
        const chat = document.getElementById('chatBox');
        const limit = document.getElementById('limitInput').value;
        const earned = getTotal();
        const wage = document.getElementById('wageInput').value;
        
        chat.innerHTML += `<div class="msg user">2026年度の税制を踏まえたアドバイスをください。</div>`;
        const aiId = "ai-" + Date.now();
        chat.innerHTML += `<div class="msg ai" id="${aiId}">分析中...</div>`;

        const prompt = `あなたはプロの学生専門コンサルタントです。2026年4月の最新税制に基づき回答してください。
            所得税の壁(178万)は上がりましたが、社保の壁(106万/130万)は維持されている罠に触れつつ、以下の状況を分析してください。
            目標：${limit}円、現在：${earned}円、時給：${wage}円`;
        
        try {
            const res = await askAI(prompt);
            document.getElementById(aiId).innerText = res;
        } catch (e) {
            document.getElementById(aiId).innerText = "エラー: " + e.message;
        }
    });

    // モーダル閉じる
    document.querySelectorAll('.close-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            helpModal.classList.remove('active');
            document.getElementById('timeModal').classList.remove('active');
        });
    });
});