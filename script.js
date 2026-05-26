document.addEventListener('DOMContentLoaded', () => {
    // Selectors
    const displayResult = document.getElementById('result');
    const displayExpression = document.getElementById('expression');
    const historyList = document.getElementById('historyList');
    
    // Controls
    const sciToggle = document.getElementById('sciToggle');
    const historyToggle = document.getElementById('historyToggle');
    const clearHistoryBtn = document.getElementById('clearHistory');
    const degRadToggle = document.getElementById('degRadToggle');
    const copyBtn = document.getElementById('copyBtn');
    
    const angleModeIndicator = document.getElementById('angleModeIndicator');
    const memoryDisplayContainer = document.getElementById('memoryDisplayContainer');
    const memoryValueDisplay = document.getElementById('memoryValueDisplay');
    
    // Containers
    const calculator = document.getElementById('calculator');
    const historyPanel = document.getElementById('historyPanel');
    
    // State
    let currentInput = '';
    let expressionString = '';
    let resultCalculated = false;
    let history = JSON.parse(localStorage.getItem('calcHistory')) || [];
    let memoryValue = parseFloat(localStorage.getItem('calcMemory')) || 0;
    let isDegree = true;

    // Initialize
    renderHistory();
    updateMemoryDisplay();

    // Audio
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    let audioCtx;
    function playClickSound() {
        try {
            if (!audioCtx) audioCtx = new AudioContext();
            if(audioCtx.state === 'suspended') audioCtx.resume();
            
            const oscillator = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(500, audioCtx.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(800, audioCtx.currentTime + 0.05);
            
            gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);
            
            oscillator.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            
            oscillator.start();
            oscillator.stop(audioCtx.currentTime + 0.05);
        } catch(e) {}
    }

    // Handlers
    sciToggle.addEventListener('click', () => {
        playClickSound();
        calculator.classList.toggle('sci-mode');
        sciToggle.classList.toggle('active');
    });

    historyToggle.addEventListener('click', () => {
        playClickSound();
        historyPanel.classList.toggle('hidden');
        historyToggle.classList.toggle('active');
    });

    clearHistoryBtn.addEventListener('click', () => {
        playClickSound();
        history = [];
        localStorage.setItem('calcHistory', JSON.stringify(history));
        renderHistory();
    });

    degRadToggle.addEventListener('click', () => {
        playClickSound();
        isDegree = !isDegree;
        if (isDegree) {
            degRadToggle.innerText = 'DEG';
            degRadToggle.classList.add('toggle-active');
            angleModeIndicator.innerText = 'DEG';
        } else {
            degRadToggle.innerText = 'RAD';
            degRadToggle.classList.remove('toggle-active');
            angleModeIndicator.innerText = 'RAD';
        }
    });

    copyBtn.addEventListener('click', () => {
        playClickSound();
        const textToCopy = displayResult.innerText;
        navigator.clipboard.writeText(textToCopy).then(() => {
            const icon = copyBtn.querySelector('i');
            icon.className = 'fa-solid fa-check';
            copyBtn.classList.add('copied');
            setTimeout(() => {
                icon.className = 'fa-regular fa-copy';
                copyBtn.classList.remove('copied');
            }, 1500);
        });
    });

    // Calculator Logic
    function updateDisplay() {
        displayExpression.innerText = expressionString;
        displayResult.innerText = currentInput || '0';
        
        if(displayResult.innerText.length > 10) {
            displayResult.style.fontSize = '2rem';
        } else {
            displayResult.style.fontSize = '3.5rem';
        }
    }

    function appendValue(value) {
        if (resultCalculated) {
            currentInput = value;
            expressionString = '';
            resultCalculated = false;
        } else {
            if (currentInput === '0' && value !== '.') {
                currentInput = value;
            } else {
                currentInput += value;
            }
        }
        updateDisplay();
    }

    function appendOperator(operator) {
        if (resultCalculated) {
            expressionString = currentInput + ' ' + operator + ' ';
            currentInput = '';
            resultCalculated = false;
        } else if (currentInput !== '') {
            expressionString += currentInput + ' ' + operator + ' ';
            currentInput = '';
        } else if (expressionString !== '') {
            expressionString = expressionString.slice(0, -3) + ' ' + operator + ' ';
        }
        updateDisplay();
    }
    
   function appendSci(funcStr) {

    if (resultCalculated) {
        expressionString = '';
        currentInput = '';
        resultCalculated = false;
    }

    const sciFunctions = [
        'sin(',
        'cos(',
        'tan(',
        'asin(',
        'acos(',
        'atan(',
        'log(',
        'ln(',
        'sqrt(',
        'cbrt(',
        'abs(',
        'cot(',
        'sec(',
        'cosec('
    ];

    if (funcStr === 'π') {

        currentInput += 'π';

    } else if (funcStr === 'e') {

        currentInput += 'e';

    } else if (funcStr === '!') {

        currentInput += '!';

    } else if (funcStr === 'inv') {

        currentInput = `1/(${currentInput || 1})`;

    } else if (sciFunctions.includes(funcStr)) {

        if (currentInput) {

            currentInput =
                funcStr + currentInput + ')';

        } else {

            currentInput += funcStr;
        }

    } else {

        currentInput += funcStr;
    }

    updateDisplay();
}

    function handleMemory(action) {
        switch(action) {
            case 'MC':
                memoryValue = 0;
                break;
            case 'MR':
                currentInput = memoryValue.toString();
                resultCalculated = false;
                break;
            case 'M+':
            case 'M-':
                let valToStore = currentInput;
                if (!valToStore && expressionString && resultCalculated) {
                    valToStore = displayResult.innerText;
                }
                if (!valToStore && !resultCalculated) {
                    // if currently building an expression, evaluate it first
                    calculateResult();
                    valToStore = displayResult.innerText;
                }
                
                let num = parseFloat(valToStore);
                if (!isNaN(num)) {
                    if(action === 'M+') memoryValue += num;
                    if(action === 'M-') memoryValue -= num;
                }
                break;
        }
        localStorage.setItem('calcMemory', memoryValue);
        updateMemoryDisplay();
        updateDisplay();
    }

    function updateMemoryDisplay() {
        if (memoryValue !== 0) {
            memoryDisplayContainer.classList.remove('hidden');
            memoryValueDisplay.innerText = memoryValue;
        } else {
            memoryDisplayContainer.classList.add('hidden');
        }
    }

    function calculateResult() {

    try {

        if (
            currentInput !== '' ||
            expressionString.endsWith(')') ||
            expressionString.endsWith('!')
        ) {

            expressionString += currentInput;

            let result =
                evaluateMath(expressionString);

            if (result !== 'Error') {

                addToHistory(
                    expressionString,
                    result
                );

                currentInput = String(result);

                expressionString += ' =';

                resultCalculated = true;

            } else {

                currentInput = 'Error';

                resultCalculated = true;
            }

            updateDisplay();
        }

    } catch {

        currentInput = 'Error';

        updateDisplay();
    }
}
    function evaluateMath(expr) {

    try {

        expr = expr
            .replace(/×/g, '*')
            .replace(/÷/g, '/')
            .replace(/π/g, 'pi')
            .replace(/√/g, 'sqrt')
            .replace(/ln\(/g, 'log(')
            .replace(/\^/g, '^');

        // DEGREE MODE
        if (isDegree) {

            expr = expr

                .replace(/sin\((.*?)\)/g,
                    (_, val) => `sin(${val} deg)`)

                .replace(/cos\((.*?)\)/g,
                    (_, val) => `cos(${val} deg)`)

                .replace(/tan\((.*?)\)/g,
                    (_, val) => `tan(${val} deg)`)

                .replace(/asin\((.*?)\)/g,
                    (_, val) =>
                    `(asin(${val}) * 180 / pi)`)

                .replace(/acos\((.*?)\)/g,
                    (_, val) =>
                    `(acos(${val}) * 180 / pi)`)

                .replace(/atan\((.*?)\)/g,
                    (_, val) =>
                    `(atan(${val}) * 180 / pi)`);
        }

        // Custom Functions
        math.import({

            sec: function(x) {
                return 1 / Math.cos(x);
            },

            cosec: function(x) {
                return 1 / Math.sin(x);
            },

            cot: function(x) {
                return 1 / Math.tan(x);
            }

        }, { override: true });

        let result = math.evaluate(expr);

        // BETTER PRECISION
        if (typeof result === 'number') {

            result = parseFloat(
                result.toPrecision(14)
            );
        }

        // HANDLE INVALID
        if (!isFinite(result)) {
            return 'Error';
        }

        return result;

    } catch (error) {

        console.log(error);

        return 'Error';
    }
}

    function addToHistory(expr, res) {
        history.unshift({ expression: expr, result: res });
        if (history.length > 20) history.pop();
        localStorage.setItem('calcHistory', JSON.stringify(history));
        renderHistory();
    }

    function renderHistory() {
        historyList.innerHTML = '';
        if (history.length === 0) {
            historyList.innerHTML = '<div class="empty-history">No history yet</div>';
            return;
        }
        
        history.forEach(item => {
            const div = document.createElement('div');
            div.className = 'history-item';
            div.innerHTML = `
                <div class="hist-expr">${item.expression} =</div>
                <div class="hist-res">${item.result}</div>
            `;
            div.addEventListener('click', () => {
                playClickSound();
                currentInput = String(item.result);
                expressionString = '';
                resultCalculated = true;
                updateDisplay();
            });
            historyList.appendChild(div);
        });
    }

    function clear() {
        currentInput = '';
        expressionString = '';
        resultCalculated = false;
        updateDisplay();
    }

    function deleteChar() {
        if (resultCalculated) {
            clear();
        } else {
            currentInput = currentInput.toString().slice(0, -1);
            updateDisplay();
        }
    }

    // Button Listeners
    document.querySelectorAll('.btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            playClickSound();
            
            btn.classList.remove('click-anim');
            void btn.offsetWidth;
            btn.classList.add('click-anim');
            
            const value = btn.getAttribute('data-value');
            const action = btn.getAttribute('data-action');
            
            if (btn.classList.contains('btn-number') || value === '.') {
                appendValue(value);
            } else if (action === 'operator') {
                appendOperator(value);
            } else if (action === 'sci') {
                appendSci(value);
            } else if (action === 'memory') {
                handleMemory(value);
            } else if (action === 'calculate') {
                calculateResult();
            } else if (action === 'clear') {
                clear();
            } else if (action === 'delete') {
                deleteChar();
            }
        });
    });

    // Keyboard Support
    window.addEventListener('keydown', (e) => {
        const key = e.key;
        let btnToAnimate = null;
        
        if (/[0-9\.]/.test(key)) {
            appendValue(key);
            btnToAnimate = Array.from(document.querySelectorAll('.btn-number')).find(b => b.getAttribute('data-value') === key);
        } else if (['+', '-', '*', '/'].includes(key)) {
            let op = key === '*' ? '×' : (key === '/' ? '÷' : key);
            appendOperator(op);
            btnToAnimate = Array.from(document.querySelectorAll('.btn-operator')).find(b => b.getAttribute('data-value') === op);
        } else if (key === 'Enter' || key === '=') {
            e.preventDefault();
            calculateResult();
            btnToAnimate = document.querySelector('.btn-equals');
        } else if (key === 'Escape') {
            clear();
            btnToAnimate = document.querySelector('[data-action="clear"]');
        } else if (key === 'Backspace') {
            deleteChar();
            btnToAnimate = document.querySelector('[data-action="delete"]');
        }
        
        if (btnToAnimate) {
            playClickSound();
            btnToAnimate.classList.remove('click-anim');
            void btnToAnimate.offsetWidth;
            btnToAnimate.classList.add('click-anim');
            btnToAnimate.style.transform = 'scale(0.92)';
            setTimeout(() => btnToAnimate.style.transform = '', 100);
        }
    });
});
