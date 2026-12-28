const socket = io();

const statusElement = document.querySelector("#status");
const questionSection = document.querySelector("#question-section");
const questionElement = document.querySelector("#question");
const answersElement = document.querySelector("#answers");
const winnerElement = document.querySelector("#winner");
const resultElement = document.querySelector("#result");
const timerElement = document.querySelector("#timer");
const feedbackElement = document.querySelector("#feedback");
const waitingElement = document.querySelector("#waiting");
const timerNumberElement = document.querySelector("#timer-number");
const timeProgressElement = document.querySelector("#time-progress");
const cursorFlare = document.querySelector(".cursor-flare");

let countdownInterval = null;

function startCountdown(seconds) {
  clearInterval(countdownInterval);
  let remaining = seconds;
  updateTimer(remaining);

  countdownInterval = setInterval(() => {
    remaining--;
    updateTimer(remaining);

    if (remaining <= 0) {
      clearInterval(countdownInterval);
    }
  }, 1000);
}

function updateTimer(seconds) {
  const remaining = Math.max(0, seconds);
  timerNumberElement.textContent = remaining;
  const circumference = 295;
  const offset = circumference - (remaining / 10) * circumference;
  timeProgressElement.style.strokeDashoffset = offset;

  if (remaining <= 3) {
    timerElement.style.filter = "drop-shadow(0 0 8px rgba(255, 91, 168, 0.75))";
  } else {
    timerElement.style.filter = "";
  }
}

function stopCountdown() {
  clearInterval(countdownInterval);
  timerNumberElement.textContent = "0";
  timeProgressElement.style.strokeDashoffset = 295;
}

document.addEventListener("pointermove", (event) => {
  cursorFlare.style.left = `${event.clientX}px`;
  cursorFlare.style.top = `${event.clientY}px`;
  cursorFlare.style.opacity = "1";
});

document.addEventListener("pointerleave", () => {
  cursorFlare.style.opacity = "0";
});

socket.on("connect", () => {
  statusElement.textContent = `מחוברת לשרת. מזהה: ${socket.id}`;
});

socket.on("disconnect", () => {
  statusElement.textContent = "החיבור לשרת נותק";
  questionSection.hidden = true;
  stopCountdown();
});

socket.on("connect_error", () => {
  statusElement.textContent = "אירעה שגיאה בהתחברות";
});

socket.on("question", ({ question, answers, timeLimit }) => {
  questionElement.textContent = question;
  answersElement.replaceChildren();
  winnerElement.textContent = "";
  resultElement.textContent = "";
  feedbackElement.textContent = "";
  startCountdown(timeLimit);
  waitingElement.hidden = true;
  questionSection.hidden = false;

  answers.forEach((answer, index) => {
    const button = document.createElement("button");
    button.dataset.key = String.fromCharCode(65 + index);
    button.append(document.createTextNode(answer));
    button.addEventListener("click", () => {
      socket.emit("answer", index + 1);

      answersElement.querySelectorAll("button").forEach((btn) => {
        btn.disabled = true;
      });
      button.classList.add("selected");
    });
    answersElement.append(button);
  });
});

document.addEventListener("keydown", (event) => {
  const keyIndex = ["a", "b", "c", "d"].indexOf(event.key.toLowerCase());

  if (keyIndex >= 0 && !questionSection.hidden) {
    const button = answersElement.querySelectorAll("button")[keyIndex];
    if (button && !button.disabled) {
      button.click();
    }
  }
});

socket.on("winner", ({ socketId }) => {
  winnerElement.textContent = `ניצחון! המשתמש ${socketId} ענה נכון`;
});

socket.on("wrong-answer", () => {
  feedbackElement.textContent = "תשובה שגויה, נסי בשאלה הבאה";
});

socket.on("answer-result", ({ correctAnswer }) => {
  resultElement.textContent = `התשובה הנכונה היא: ${correctAnswer}`;
  stopCountdown();
  questionSection.hidden = true;
  waitingElement.hidden = false;

  answersElement.querySelectorAll("button").forEach((btn) => {
    btn.disabled = true;
  });
});
