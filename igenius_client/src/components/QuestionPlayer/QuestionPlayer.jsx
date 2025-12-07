// src/components/QuestionPlayer.jsx
import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Pause,
  SkipForward,
  Volume2,
  Settings,
  Home,
  RotateCcw,
  Check,
  Clock,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  Grid,
  Calculator,
} from "lucide-react";

export const QuestionPlayer = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [selectedSets, setSelectedSets] = useState([]);
  const [currentSetIndex, setCurrentSetIndex] = useState(0);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showAnswers, setShowAnswers] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [currentStep, setCurrentStep] = useState(0);
  const [userAnswers, setUserAnswers] = useState({});
  const [timer, setTimer] = useState(0);
  const [isAutoPlay, setIsAutoPlay] = useState(false);

  const speechRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    // Load selected sets from localStorage
    const savedSets = localStorage.getItem("selectedQuestionSets");
    if (savedSets) {
      try {
        const parsedSets = JSON.parse(savedSets);
        setSelectedSets(parsedSets);
      } catch (error) {
        console.error("Error parsing saved sets:", error);
      }
    } else if (location.state?.selectedSets) {
      setSelectedSets(location.state.selectedSets);
    }
  }, [location.state]);

  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        setTimer((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }

    return () => clearInterval(timerRef.current);
  }, [isPlaying]);

  const currentSet = selectedSets[currentSetIndex];
  const currentQuestions = currentSet?.questions || [];
  const currentQuestion = currentQuestions[currentQuestionIndex];
  const totalQuestions = selectedSets.reduce(
    (total, set) => total + (set.questions?.length || 0),
    0
  );
  const completedQuestions = Object.keys(userAnswers).length;

  const speakText = (text) => {
    if ("speechSynthesis" in window) {
      if (speechRef.current) {
        speechSynthesis.cancel();
      }

      const speech = new SpeechSynthesisUtterance(text);
      speech.rate = playbackSpeed;
      speech.pitch = 1;
      speech.volume = 1;

      speech.onend = () => {
        if (isAutoPlay && currentStep < getTotalSteps()) {
          setTimeout(() => {
            setCurrentStep((prev) => prev + 1);
          }, 500);
        }
      };

      speechRef.current = speech;
      speechSynthesis.speak(speech);
    }
  };

  const getTotalSteps = () => {
    if (!currentQuestion?.display_data?.rows) return 0;
    const totalRows = currentQuestion.display_data.rows.length;
    // Steps: 1 announcement + (rows * (columns + 2)) + 1 prompt
    return 1 + totalRows * (10 + 2) + 1;
  };

  const handlePlay = () => {
    if (!isPlaying) {
      setIsPlaying(true);
      if (currentStep === 0) {
        speakText(`Question ${currentQuestion.question_number}. Starting now.`);
      }
    } else {
      setIsPlaying(false);
      if (speechRef.current) {
        speechSynthesis.cancel();
      }
    }
  };

  const handleNext = () => {
    if (currentQuestionIndex < currentQuestions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setCurrentStep(0);
      setTimer(0);
    } else if (currentSetIndex < selectedSets.length - 1) {
      setCurrentSetIndex((prev) => prev + 1);
      setCurrentQuestionIndex(0);
      setCurrentStep(0);
      setTimer(0);
    } else {
      // All done
      setIsPlaying(false);
      setShowAnswers(true);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex((prev) => prev - 1);
      setCurrentStep(0);
      setTimer(0);
    }
  };

  const handleAnswerSubmit = (questionId, answers) => {
    setUserAnswers((prev) => ({
      ...prev,
      [questionId]: {
        answers,
        timestamp: new Date().toISOString(),
        timeSpent: timer,
      },
    }));
    handleNext();
  };

  const handleRestart = () => {
    setCurrentSetIndex(0);
    setCurrentQuestionIndex(0);
    setCurrentStep(0);
    setIsPlaying(false);
    setShowAnswers(false);
    setUserAnswers({});
    setTimer(0);
  };

  const handleExit = () => {
    if (speechRef.current) {
      speechSynthesis.cancel();
    }
    navigate("/");
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  const renderQuestionGrid = () => {
    if (!currentQuestion?.display_data) return null;

    const { columns, rows } = currentQuestion.display_data;
    const currentRow = Math.floor((currentStep - 1) / (columns.length + 2));
    const currentCol = ((currentStep - 1) % (columns.length + 2)) - 1;

    return (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className="p-4 bg-gray-50 border border-gray-300 text-center font-semibold"></th>
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  className={`p-4 border border-gray-300 text-center font-semibold ${
                    isPlaying && currentRow >= 0 && currentCol === idx
                      ? "bg-blue-100"
                      : "bg-gray-50"
                  }`}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIdx) => (
              <tr key={rowIdx}>
                <td
                  className={`p-4 border border-gray-300 text-center font-medium ${
                    isPlaying && currentRow === rowIdx && currentCol === -1
                      ? "bg-blue-100"
                      : "bg-gray-50"
                  }`}
                >
                  Row {rowIdx + 1}
                </td>
                {row.map((cell, colIdx) => (
                  <td
                    key={colIdx}
                    className={`p-4 border border-gray-300 text-center font-mono text-lg transition-colors ${
                      isPlaying &&
                      currentRow >= rowIdx &&
                      (currentRow > rowIdx ||
                        (currentRow === rowIdx && currentCol >= colIdx))
                        ? "bg-blue-50"
                        : "bg-white"
                    } ${cell >= 0 ? "text-gray-800" : "text-red-600"}`}
                  >
                    {cell >= 0 ? `+${cell}` : cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderAnswerInput = () => {
    if (!currentQuestion?.display_data) return null;

    const { columns } = currentQuestion.display_data;
    const submittedAnswers = userAnswers[currentQuestion.id]?.answers;

    return (
      <div className="mt-8">
        <h3 className="text-lg font-semibold text-gray-700 mb-4">
          Enter Your Answers:
        </h3>
        <div className="grid grid-cols-10 gap-2 mb-6">
          {columns.map((col, idx) => (
            <div key={idx} className="text-center">
              <div className="font-medium text-gray-600 mb-1 text-sm">
                {col}
              </div>
              <input
                type="number"
                value={submittedAnswers?.[idx] || ""}
                onChange={(e) => {
                  const newAnswers = submittedAnswers
                    ? [...submittedAnswers]
                    : Array(10).fill("");
                  newAnswers[idx] = e.target.value;
                  handleAnswerSubmit(currentQuestion.id, newAnswers);
                }}
                className="w-full p-2 border border-gray-300 rounded text-center font-mono text-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                placeholder="?"
                disabled={!!submittedAnswers}
              />
            </div>
          ))}
        </div>

        {submittedAnswers && (
          <div className="text-green-600 font-medium flex items-center gap-2">
            <Check className="w-5 h-5" />
            Answers submitted in{" "}
            {formatTime(userAnswers[currentQuestion.id].timeSpent)}
          </div>
        )}
      </div>
    );
  };

  const renderSummary = () => {
    if (!showAnswers) return null;

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="mt-8 bg-gradient-to-br from-green-50 to-emerald-100 border border-green-200 rounded-2xl p-8"
      >
        <h3 className="text-2xl font-bold text-gray-800 mb-6 text-center">
          Practice Complete! 🎉
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="text-3xl font-bold text-blue-600 mb-2">
              {completedQuestions}
            </div>
            <div className="text-gray-600">Questions Completed</div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="text-3xl font-bold text-green-600 mb-2">
              {formatTime(timer)}
            </div>
            <div className="text-gray-600">Total Time</div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="text-3xl font-bold text-purple-600 mb-2">
              {selectedSets.length}
            </div>
            <div className="text-gray-600">Sets Played</div>
          </div>
        </div>

        <div className="flex justify-center gap-4">
          <button
            onClick={handleRestart}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center gap-2"
          >
            <RotateCcw className="w-5 h-5" />
            Restart Practice
          </button>
          <button
            onClick={handleExit}
            className="px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium flex items-center gap-2"
          >
            <Home className="w-5 h-5" />
            Return Home
          </button>
        </div>
      </motion.div>
    );
  };

  if (selectedSets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-8">
        <div className="text-center max-w-md">
          <Calculator className="w-16 h-16 text-gray-400 mx-auto mb-6" />
          <h2 className="text-2xl font-bold text-gray-800 mb-4">
            No Question Sets Selected
          </h2>
          <p className="text-gray-600 mb-8">
            Please go back and select some question sets to practice.
          </p>
          <button
            onClick={() => navigate("/")}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            Go Back Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
      {/* Header */}
      <div className="bg-white border-b shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={handleExit}
                className="flex items-center gap-2 text-gray-600 hover:text-gray-800"
              >
                <Home className="w-5 h-5" />
                <span className="hidden sm:inline">Exit</span>
              </button>

              <div className="hidden md:block">
                <div className="text-sm text-gray-500">Current Set</div>
                <div className="font-semibold text-gray-800">
                  {currentSet?.name} • {currentSet?.question_type?.name}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-6">
              <div className="text-right hidden sm:block">
                <div className="text-sm text-gray-500">Progress</div>
                <div className="font-semibold">
                  Q {currentQuestionIndex + 1} of {currentQuestions.length}
                </div>
              </div>

              <div className="flex items-center gap-2 bg-gray-100 px-3 py-2 rounded-lg">
                <Clock className="w-4 h-4 text-gray-600" />
                <span className="font-mono font-medium">
                  {formatTime(timer)}
                </span>
              </div>

              <button
                onClick={() => setShowAnswers(!showAnswers)}
                className={`p-2 rounded-lg ${
                  showAnswers
                    ? "bg-green-100 text-green-700"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {showAnswers ? (
                  <EyeOff className="w-5 h-5" />
                ) : (
                  <Eye className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>Overall Progress</span>
            <span>
              {completedQuestions} / {totalQuestions}
            </span>
          </div>
          <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{
                width: `${(completedQuestions / totalQuestions) * 100}%`,
              }}
              transition={{ duration: 0.5 }}
              className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
            />
          </div>

          <div className="flex justify-between mt-4 text-sm">
            <span className="text-gray-600">
              Set {currentSetIndex + 1} of {selectedSets.length}
            </span>
            <span className="font-medium">
              Question {currentQuestion?.question_number}
            </span>
          </div>
        </div>

        {/* Question Display */}
        <motion.div
          key={currentQuestion?.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8 mb-8"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">
                Question {currentQuestion?.question_number}
              </h2>
              <p className="text-gray-600">
                {currentSet?.question_type?.name} • {currentSet?.name}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div
                className={`px-3 py-1 rounded-full text-sm font-medium ${
                  currentQuestion?.difficulty === "easy"
                    ? "bg-green-100 text-green-800"
                    : currentQuestion?.difficulty === "medium"
                    ? "bg-yellow-100 text-yellow-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                {currentQuestion?.difficulty || "Medium"}
              </div>
            </div>
          </div>

          {/* Question Grid */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-700">
                Calculate the sum for each column:
              </h3>
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Grid className="w-4 h-4" />
                {currentQuestion?.display_data?.total_rows || 5} × 10 Grid
              </div>
            </div>

            {renderQuestionGrid()}
          </div>

          {/* Answer Input */}
          {!showAnswers && renderAnswerInput()}

          {/* Summary */}
          {renderSummary()}
        </motion.div>

        {/* Controls */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={handlePrevious}
                disabled={currentQuestionIndex === 0}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <ChevronLeft className="w-5 h-5" />
                Previous
              </button>

              <button
                onClick={handlePlay}
                className={`px-6 py-2 rounded-lg font-medium flex items-center gap-2 ${
                  isPlaying
                    ? "bg-red-100 text-red-700 hover:bg-red-200"
                    : "bg-green-100 text-green-700 hover:bg-green-200"
                }`}
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-5 h-5" />
                    Pause Reading
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5" />
                    Start Reading
                  </>
                )}
              </button>

              <button
                onClick={handleNext}
                disabled={
                  currentQuestionIndex === currentQuestions.length - 1 &&
                  currentSetIndex === selectedSets.length - 1
                }
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                Next
                <ChevronRight className="w-5 h-5" />
              </button>

              <button
                onClick={() => setIsAutoPlay(!isAutoPlay)}
                className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 ${
                  isAutoPlay
                    ? "bg-blue-100 text-blue-700"
                    : "bg-gray-100 text-gray-700"
                }`}
              >
                <SkipForward className="w-5 h-5" />
                Auto: {isAutoPlay ? "On" : "Off"}
              </button>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Volume2 className="w-5 h-5 text-gray-500" />
                <select
                  value={playbackSpeed}
                  onChange={(e) => setPlaybackSpeed(parseFloat(e.target.value))}
                  className="border border-gray-300 rounded-lg px-3 py-2 text-gray-700"
                >
                  <option value="0.5">0.5x</option>
                  <option value="0.75">0.75x</option>
                  <option value="1">1x</option>
                  <option value="1.25">1.25x</option>
                  <option value="1.5">1.5x</option>
                  <option value="2">2x</option>
                </select>
              </div>

              <button
                onClick={handleRestart}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 flex items-center gap-2"
              >
                <RotateCcw className="w-5 h-5" />
                Restart
              </button>

              {showAnswers && (
                <button
                  onClick={() => navigate("/")}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  Finish & Exit
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
