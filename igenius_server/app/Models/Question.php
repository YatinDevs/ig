<?php
// app/Models/Question.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Casts\Attribute;

class Question extends Model
{
    protected $fillable = [
        'question_set_id',
        'question_number',
        'data',
        'answers',
        'difficulty',
        'time_estimate'
    ];
    
    protected $casts = [
        'data' => 'array',
        'answers' => 'array'
    ];
    
    public function questionSet(): BelongsTo
    {
        return $this->belongsTo(QuestionSet::class);
    }
    
    // Accessor for level through relationships
    protected function level(): Attribute
    {
        return Attribute::make(
            get: fn() => $this->questionSet->week->level
        );
    }
    
    // Accessor for week through relationships
    protected function week(): Attribute
    {
        return Attribute::make(
            get: fn() => $this->questionSet->week
        );
    }
    
    // Accessor for question type through relationships
    protected function questionType(): Attribute
    {
        return Attribute::make(
            get: fn() => $this->questionSet->questionType
        );
    }
    
    // Check if question belongs to specific level
    public function belongsToLevel($levelSlug): bool
    {
        return $this->questionSet->week->level->slug === $levelSlug;
    }
    
    // Check if question belongs to specific week
    public function belongsToWeek($weekNumber): bool
    {
        return $this->questionSet->week->week_number === $weekNumber;
    }
    
    // Display data accessor (same as before)
    protected function displayData(): Attribute
    {
        return Attribute::make(
            get: function () {
                $data = $this->data ?? [];
                
                if (empty($data) || !isset($data['grid'])) {
                    return [
                        'columns' => ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'],
                        'rows' => [],
                        'total_rows' => 0,
                        'total_columns' => 10
                    ];
                }
                
                return [
                    'columns' => $data['columns'] ?? ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'],
                    'rows' => $data['grid'],
                    'total_rows' => count($data['grid']),
                    'total_columns' => count($data['columns'] ?? ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'])
                ];
            }
        );
    }
    
    // Speech text accessor (same as before)
    protected function speechText(): Attribute
    {
        return Attribute::make(
            get: function () {
                $displayData = $this->display_data;
                $columns = $displayData['columns'];
                $rows = $displayData['rows'];
                
                $speech = "Question {$this->question_number}. ";
                
                foreach ($rows as $rowIndex => $row) {
                    $speech .= "Row " . ($rowIndex + 1) . ": ";
                    foreach ($row as $colIndex => $value) {
                        $columnName = $columns[$colIndex] ?? 'Column ' . ($colIndex + 1);
                        if ($value >= 0) {
                            $speech .= "{$columnName}, plus {$value}. ";
                        } else {
                            $speech .= "{$columnName}, minus " . abs($value) . ". ";
                        }
                    }
                    $speech .= "Next row. ";
                }
                
                $speech .= "Calculate the sum for each column.";
                return $speech;
            }
        );
    }
}