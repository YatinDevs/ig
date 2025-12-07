<?php
// app/Http/Controllers/Api/LevelController.php

namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\Level;
use App\Models\Week;
use App\Models\QuestionSet;
use Illuminate\Http\Request;

class LevelController extends Controller
{
    // Get all levels
    public function index()
    {
        $levels = Level::where('is_active', true)
            ->orderBy('order')
            ->get(['id', 'name', 'slug', 'order', 'description']);
        
        return response()->json([
            'success' => true,
            'data' => $levels
        ]);
    }
    
    // Get a specific level with its weeks
    public function show($slug)
    {
        $level = Level::where('slug', $slug)
            ->where('is_active', true)
            ->with(['weeks' => function($query) {
                $query->where('is_active', true)
                      ->orderBy('week_number')
                      ->select(['id', 'level_id', 'week_number', 'title', 'total_sets']);
            }])
            ->firstOrFail();
        
        return response()->json([
            'success' => true,
            'data' => $level
        ]);
    }
    
    // Get weeks for a specific level
    public function getWeeks($slug)
    {
        $level = Level::where('slug', $slug)
            ->where('is_active', true)
            ->firstOrFail();
        
        $weeks = $level->weeks()
            ->where('is_active', true)
            ->orderBy('week_number')
            ->get(['id', 'week_number', 'title', 'total_sets']);
        
        return response()->json([
            'success' => true,
            'data' => [
                'level' => $level->only(['id', 'name', 'slug']),
                'weeks' => $weeks
            ]
        ]);
    }
    
    // Get question sets for a specific week (with level validation)
    public function getWeekQuestionSets($levelSlug, $weekNumber)
    {
        // First, get the level
        $level = Level::where('slug', $levelSlug)
            ->where('is_active', true)
            ->firstOrFail();
        
        // Get the week for this specific level
        $week = Week::where('level_id', $level->id)
            ->where('week_number', $weekNumber)
            ->where('is_active', true)
            ->firstOrFail();
        
        // Get question sets for this week
        $questionSets = $week->questionSets()
            ->with(['questionType' => function($query) {
                $query->select(['id', 'name', 'slug', 'icon']);
            }])
            ->orderBy('set_number')
            ->get(['id', 'week_id', 'question_type_id', 'name', 'set_number', 'total_questions', 'time_limit', 'difficulty']);
        
        // Group by question type for frontend display
        $groupedSets = $questionSets->groupBy('questionType.slug')->map(function($sets, $typeSlug) {
            return [
                'type' => $sets->first()->questionType,
                'sets' => $sets->sortBy('set_number')->values()
            ];
        })->values();
        
        return response()->json([
            'success' => true,
            'data' => [
                'level' => $level->only(['id', 'name', 'slug']),
                'week' => $week->only(['id', 'week_number', 'title']),
                'question_sets' => $groupedSets
            ]
        ]);
    }
    
    // Get all questions for a question set (with validation)
    public function getQuestionSetQuestions($levelSlug, $weekNumber, $questionSetId)
    {
        // Validate the chain: Level → Week → QuestionSet
        $level = Level::where('slug', $levelSlug)
            ->where('is_active', true)
            ->firstOrFail();
        
        $week = Week::where('level_id', $level->id)
            ->where('week_number', $weekNumber)
            ->where('is_active', true)
            ->firstOrFail();
        
        $questionSet = QuestionSet::where('week_id', $week->id)
            ->where('id', $questionSetId)
            ->where('is_active', true)
            ->with(['questionType', 'questions' => function($query) {
                $query->orderBy('question_number');
            }])
            ->firstOrFail();
        
        // Format questions with display data
        $questions = $questionSet->questions->map(function($question) {
            return [
                'id' => $question->id,
                'question_number' => $question->question_number,
                'display_data' => $question->display_data,
                'answers' => $question->answers,
                'speech_text' => $question->speech_text,
                'difficulty' => $question->difficulty,
                'time_estimate' => $question->time_estimate
            ];
        });
        
        return response()->json([
            'success' => true,
            'data' => [
                'level' => $level->only(['id', 'name', 'slug']),
                'week' => $week->only(['id', 'week_number', 'title']),
                'question_set' => [
                    'id' => $questionSet->id,
                    'name' => $questionSet->name,
                    'set_number' => $questionSet->set_number,
                    'total_questions' => $questionSet->total_questions,
                    'time_limit' => $questionSet->time_limit,
                    'difficulty' => $questionSet->difficulty,
                    'question_type' => $questionSet->questionType
                ],
                'questions' => $questions
            ]
        ]);
    }
}