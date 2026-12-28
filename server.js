import express from "express";
import http from "node:http";
import { Server } from "socket.io";

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

const questions = [
  {
    question: "איזה מספר הבא בסדרה: 2, 6, 12, 20, ?",
    answers: ["28", "30", "32", "36"],
    correctAnswer: 2
  },
  {
    question: "שלוש מתגים נמצאים בחדר אחד, ונורת אור בחדר אחר. כל מתג מתאים לנורה אחת. כמה ביקורים בחדר הנורה נדרשים כדי לזהות את כולם?",
    answers: ["1", "2", "3", "4"],
    correctAnswer: 1
  },
  {
    question: "מהו המספר הבינארי 1010 בבסיס עשרוני?",
    answers: ["8", "10", "12", "20"],
    correctAnswer: 2
  },
  {
    question: "במשוואה 6 = 3 × ? + 0, איזה מספר צריך להשלים?",
    answers: ["1", "2", "3", "6"],
    correctAnswer: 2
  },
  {
    question: "בבית 4 קירות, בכל קיר יש חתול אחד ובכל חתול 3 חתלתולים. כמה חתולים יש?",
    answers: ["4", "8", "12", "16"],
    correctAnswer: 4
  },
  {
    question: "מספר ספרותיו 3 וסכומן 6. אם ספרת האחדות גדולה פי 2 מספרת המאות, מה המספר?",
    answers: ["123", "132", "213", "231"],
    correctAnswer: 1
  },
  {
    question: "איזה מספר קטן יותר: 0.6 או 0.58?",
    answers: ["0.58", "0.6", "שניהם שווים", "אי אפשר לדעת"],
    correctAnswer: 1
  },
  {
    question: "יש 5 מוצרים, וכל מוצר ניתן לקנות רק פעם אחת. כמה אפשרויות בחירה שונות יש?",
    answers: ["5", "10", "25", "32"],
    correctAnswer: 4
  },
  {
    question: "במחרוזת AABCAA כמה הופעות שונות של האות A יש?",
    answers: ["3", "4", "5", "6"],
    correctAnswer: 1
  },
  {
    question: "אם היום זה שלישי, מה יהיה היום בעוד 10 ימים?",
    answers: ["שבת", "ראשון", "שני", "חמישי"],
    correctAnswer: 2
  }
];

const QUESTION_TIME = 10000;
const PAUSE_TIME = 3000;

let currentQuestion = null;
let questionTimer = null;
let answeredPlayers = new Set();
let lastIndex = -1;
let questionStartTime = 0;

const getPublicQuestion = () => {
  const elapsed = Date.now() - questionStartTime;
  const remainingSeconds = Math.ceil((QUESTION_TIME - elapsed) / 1000);

  return {
    question: currentQuestion.question,
    answers: currentQuestion.answers,
    timeLimit: remainingSeconds
  };
}

const sendRandomQuestion = () => {
  clearTimeout(questionTimer);

  let randomIndex;
  do {
    randomIndex = Math.floor(Math.random() * questions.length);
  } while (randomIndex === lastIndex && questions.length > 1);

  lastIndex = randomIndex;
  currentQuestion = questions[randomIndex];
  answeredPlayers.clear();
  questionStartTime = Date.now();

  io.emit("question", getPublicQuestion());

  questionTimer = setTimeout(() => {
    endRound(null);
  }, QUESTION_TIME);
}

const endRound = (winnerId) => {
  clearTimeout(questionTimer);

  const correctAnswer = currentQuestion.correctAnswer;
  currentQuestion = null;

  if (winnerId) {
    io.emit("winner", { socketId: winnerId });
  }

  io.emit("answer-result", { correctAnswer });

  questionTimer = setTimeout(sendRandomQuestion, PAUSE_TIME);
}

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);

  if (currentQuestion) {
    socket.emit("question", getPublicQuestion());
  }

  socket.on("answer", (answerNumber) => {
    if (!currentQuestion) {
      return;
    }

    if (answeredPlayers.has(socket.id)) {
      return;
    }
    answeredPlayers.add(socket.id);

    if (answerNumber === currentQuestion.correctAnswer) {
      endRound(socket.id);
    } else {
      socket.emit("wrong-answer");
    }
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

const PORT = 3000;

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  sendRandomQuestion();
});