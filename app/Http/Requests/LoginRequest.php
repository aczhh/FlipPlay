<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

// [MODUL 5 - AUTH] Validasi data login
class LoginRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ];
    }
}
