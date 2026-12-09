const display = document.querySelector("#display");
const buttons = document.querySelector(".buttons");

let expression = "";
let justCalculated = false;

function updateDisplay(value = expression) {
    display.value = value || "0";
}

function parseExpression(input) {
    const tokens = input.match(/(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[+\-*/%]/gi);
    if (!tokens || tokens.join("") !== input.replace(/\s/g, "")) {
        throw new Error("Expressão inválida");
    }

    let position = 0;

    function parsePrimary() {
        const token = tokens[position];

        if (token === "+" || token === "-") {
            position += 1;
            const value = parsePrimary();
            return token === "-" ? -value : value;
        }

        if (!token || !/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(token)) {
            throw new Error("Expressão inválida");
        }

        position += 1;
        let value = Number(token);
        while (tokens[position] === "%") {
            value /= 100;
            position += 1;
        }
        return value;
    }

    function parseTerm() {
        let value = parsePrimary();
        while (tokens[position] === "*" || tokens[position] === "/") {
            const operator = tokens[position];
            position += 1;
            const right = parsePrimary();
            value = operator === "*" ? value * right : value / right;
        }
        return value;
    }

    function parseSum() {
        let value = parseTerm();
        while (tokens[position] === "+" || tokens[position] === "-") {
            const operator = tokens[position];
            position += 1;
            const right = parseTerm();
            value = operator === "+" ? value + right : value - right;
        }
        return value;
    }

    const result = parseSum();
    if (position !== tokens.length) {
        throw new Error("Expressão inválida");
    }
    return result;
}

function currentNumberMatch() {
    return expression.match(/(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i);
}

function enterValue(value) {
    if (justCalculated || expression === "Erro") {
        expression = "";
        justCalculated = false;
    }

    const currentNumber = currentNumberMatch();
    if (value === ".") {
        if (currentNumber && currentNumber[0].includes(".")) return;
        expression += currentNumber ? "." : "0.";
    } else {
        expression += value;
    }

    updateDisplay();
}

function enterOperator(operator) {
    if (expression === "Erro") {
        expression = "";
        justCalculated = false;
    }
    if (!expression) {
        if (operator === "-") expression = "-";
        updateDisplay();
        return;
    }
    if (expression === "-") {
        updateDisplay();
        return;
    }

    if (expression.endsWith(".")) expression = expression.slice(0, -1);

    if (/[+\-*/]$/.test(expression)) {
        const last = expression.slice(-1);
        const beforeLast = expression.slice(-2, -1);
        const hasUnaryMinus = last === "-" && /[+\-*/]/.test(beforeLast);

        if (hasUnaryMinus) {
            expression = expression.slice(0, -2) + operator;
        } else if (operator === "-" && last !== "-") {
            expression += operator;
        } else {
            expression = expression.slice(0, -1) + operator;
        }
    } else {
        expression += operator;
    }

    justCalculated = false;
    updateDisplay();
}

function enterPercent() {
    if (expression === "Erro") return;
    const match = currentNumberMatch();
    if (!match || expression.endsWith("%")) return;

    let start = match.index;
    let operand = Number(match[0]);
    if (start > 0 && expression[start - 1] === "-") {
        const beforeSign = expression[start - 2];
        if (start === 1 || /[+\-*/]/.test(beforeSign)) {
            start -= 1;
            operand *= -1;
        }
    }

    const prefix = expression.slice(0, start);
    const last = prefix.slice(-1);
    const leftExpression = prefix.slice(0, -1);
    const isBinaryOperator = /[+\-*/]/.test(last) &&
        leftExpression.length > 0 &&
        !/[+\-*/]$/.test(leftExpression);

    let percentValue = operand / 100;
    if (isBinaryOperator && (last === "+" || last === "-")) {
        percentValue *= parseExpression(leftExpression);
    }

    expression = prefix + String(Number(percentValue.toPrecision(12)));
    justCalculated = false;
    updateDisplay();
}

function calculate() {
    if (!expression || expression === "Erro") return;

    let input = expression;
    if (/[+\-*/]$/.test(input)) input = input.slice(0, -1);
    if (!input || input === "-") return;

    try {
        const result = parseExpression(input);
        if (!Number.isFinite(result)) throw new Error("Resultado inválido");

        expression = String(Number(result.toPrecision(12)));
        justCalculated = true;
        updateDisplay();
    } catch {
        expression = "Erro";
        justCalculated = false;
        updateDisplay();
    }
}

function clear() {
    expression = "";
    justCalculated = false;
    updateDisplay();
}

function backspace() {
    if (expression === "Erro") {
        clear();
        return;
    }
    expression = expression.slice(0, -1);
    justCalculated = false;
    updateDisplay();
}

buttons.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;

    const value = button.dataset.value;
    const action = button.dataset.action;

    if (action === "clear") clear();
    else if (action === "backspace") backspace();
    else if (action === "calculate") calculate();
    else if (value === "%") enterPercent();
    else if (/[+\-*/]/.test(value)) enterOperator(value);
    else if (/^\d$/.test(value) || value === ".") enterValue(value);
});

document.addEventListener("keydown", (event) => {
    if (/^\d$/.test(event.key) || event.key === ".") {
        enterValue(event.key);
    } else if (["+", "-", "*", "/"].includes(event.key)) {
        enterOperator(event.key);
    } else if (event.key === "%") {
        enterPercent();
    } else if (event.key === "Enter" || event.key === "=") {
        calculate();
    } else if (event.key === "Backspace") {
        backspace();
    } else if (event.key === "Escape") {
        clear();
    }
});
