<div align="center">

# 🧠 Mansik Santulan Score (MindScope)
### Student Social Media & Mental Health Score Predictor

[![Live Demo](https://img.shields.io/badge/Live%20Demo-MindScope%20UI-10B981?style=for-the-badge&logo=render&logoColor=white)](https://mansik-santulan-score-1-149h.onrender.com)
[![Status](https://img.shields.io/badge/Status-Live-brightgreen?style=for-the-badge)]()
![Python](https://img.shields.io/badge/Python-3.x-3776AB?style=for-the-badge&logo=python&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-1.6.1-F7931E?style=for-the-badge&logo=scikitlearn&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Pydantic](https://img.shields.io/badge/Pydantic-Validated-E92063?style=for-the-badge&logo=pydantic&logoColor=white)

An end-to-end machine learning web application that predicts a student's **Mental Health Score** (`3.6` – `9.4`) from daily social media habits, lifestyle factors, demographics, and stress levels — built with a reproducible `scikit-learn` pipeline, validated **FastAPI + Pydantic** inference backend, and the **MindScope** web interface deployed live on **Render**.

🔗 **Live Web App:** [mansik-santulan-score-1-149h.onrender.com](https://mansik-santulan-score-1-149h.onrender.com)

</div>

> [!TIP]
> **Live Deployment:** Both the **MindScope** frontend ([`index.html`](index.html), [`style.css`](style.css), [`script.js`](script.js)) and the **FastAPI** prediction service ([`main.py`](main.py)) are live on Render. *(Note: On Render's free tier, the first request after inactivity may take a few seconds while the service wakes up.)*

---

## 📌 Problem Statement

Excessive social media usage, poor sleep, low physical activity, and high academic stress can significantly impact student well-being. Given 12 demographic, behavioral, and lifestyle features for a student, this **regression** project predicts their continuous `Mental_Health_Score` while keeping all preprocessing inside a single production-ready `scikit-learn` pipeline.

---

## 🗺️ System Architecture

The project implements a five-phase **ML → API → Web** architecture (also documented in [`ML Project.html`](ML%20Project.html)):

```mermaid
flowchart LR
    A["📊 Raw Dataset<br/>(5,000 Students, 13 Cols)"] --> B["🧹 Cleaning & Engineering<br/>(Dedup, Clip, Country Top-10)"]
    B --> C["⚙️ ColumnTransformer<br/>(Log1p, Scale, Ordinal, OHE)"]
    C --> D["🤖 Random Forest Pipeline<br/>(RandomizedSearchCV)"]
    D --> E["💾 Saved Pipeline<br/>(Mental_Health_Model.pkl)"]
    E --> F["⚡ FastAPI + Pydantic<br/>(POST /predict on Render)"]
    F --> G["🌐 MindScope Web UI<br/>(HTML / CSS / JS on Render)"]
```

---

## ✅ Implementation Highlights

### Phase 01 — Machine Learning Model Build *(Completed)*
- [x] Loaded & inspected dataset (`5,000` rows × `13` columns, `0` missing values)
- [x] Exploratory Data Analysis (6 targeted plots + IQR outlier analysis)
- [x] Data cleaning (removed `2` duplicate rows → `4,998` rows; clipped negative `Physical_Activity_Hours` minimum `-0.4` to `0.0`)
- [x] Skewness check across numeric columns (`Study_Hours` skew `0.436` handled via `np.log1p`)
- [x] Feature engineering (`Country` reduced from `111` unique values to Top 10 + `"Other"`)
- [x] Leakage-free train/test split (`70/30`, `random_state=42`) performed prior to preprocessing
- [x] Unified `ColumnTransformer` + `Pipeline` architecture
- [x] Trained & evaluated `LinearRegression` baseline and `RandomForestRegressor` pipeline (`0.8779` test R², `0.3468` MAE)
- [x] Tuned `RandomForestRegressor` with 5-fold `RandomizedSearchCV` (`n_iter=15`) and serialized the full pipeline to `Mental_Health_Model.pkl` via `joblib`

### Phase 02 — FastAPI Service Layer *(Completed)*
- [x] Loads serialized `Mental_Health_Model.pkl` once at startup in `main.py`
- [x] Exposes `POST /predict` and `GET /` endpoints with `CORSMiddleware` configured for cross-origin browser requests

### Phase 03 — Pydantic Validation *(Completed)*
- [x] Strict `StudentData` request schema with `Field` bounds (`ge`/`le`) and `Literal` enums for categorical inputs
- [x] Typed `PredictionResponse` output schema returning rounded predictions and automatic `422` errors for invalid payloads

### Phase 04 — MindScope Frontend UI *(Completed)*
- [x] Built **MindScope** (`index.html`, `style.css`, `script.js`) — a 4-section responsive assessment covering all 12 validated features
- [x] Includes live progress ring (`0/12`), section pills, one-click sample filler, light/dark theme toggle, animated SVG score dial, and a tailored action plan based on user inputs

### Phase 05 — Deployment *(Completed)*
- [x] Pinned runtime dependencies in `requirements.txt` (`scikit-learn==1.6.1`, `fastapi`, `uvicorn[standard]`, `joblib`, `pandas`, `numpy`)
- [x] Deployed FastAPI inference backend (`https://mansik-santulan-score-kdyw.onrender.com`) and MindScope UI (`https://mansik-santulan-score-1-149h.onrender.com`) on Render

---

## 📊 Dataset Overview

**Source file:** `Student Social Media And Mental Health Impact.csv`
- **Rows:** `5,000` raw (`4,998` after dropping 2 duplicates)
- **Features:** `12` input features + `1` continuous target (`Mental_Health_Score`)
- **Target range:** `3.6` to `9.4` (mean: `6.23`, std: `1.28`)

| Feature | Type | Values / Range | Preprocessing Strategy |
| :--- | :--- | :--- | :--- |
| `Age` | Numeric (`int64`) | `18` – `24` (API accepts `10` – `120`) | `StandardScaler` |
| `Avg_Daily_Usage_Hours` | Numeric (`float64`) | `1.0` – `8.8` hrs | `StandardScaler` |
| `Daily_Unlocks` | Numeric (`int64`) | `62` – `273` unlocks | `StandardScaler` |
| `Study_Hours` | Numeric (`float64`) | `0.3` – `8.3` hrs (skew: `0.436`) | `np.log1p` → `StandardScaler` |
| `Physical_Activity_Hours` | Numeric (`float64`) | Clipped `>= 0.0` (fixed `-0.4` glitch) | `StandardScaler` |
| `Sleep_Hours_Per_Night` | Numeric (`float64`) | Mean `6.63` hrs | `StandardScaler` |
| `Stress_Level` | Ordinal (`object`) | `Low`, `Medium`, `High`, `Very High` | `OrdinalEncoder` (`0` → `3`) |
| `Gender` | Nominal (`object`) | `Male`, `Female` | `OneHotEncoder` |
| `Academic_Level` | Nominal (`object`) | `High School`, `Undergraduate`, `Graduate` | `OneHotEncoder` |
| `Most_Used_Platform` | Nominal (`object`) | 12 platforms (`Instagram`, `TikTok`, `YouTube`, `Facebook`, `LinkedIn`, `Snapchat`, `Twitter`, `WhatsApp`, `WeChat`, `LINE`, `KakaoTalk`, `VKontakte`) | `OneHotEncoder` |
| `Purpose_Of_Use` | Nominal (`object`) | `Networking`, `Education`, `Entertainment`, `News` | `OneHotEncoder` |
| `Country` → `grouped_countries` | Nominal (`object`) | `111` unique → Top 10 (`Other`, `India`, `USA`, `Canada`, `Australia`, `UK`, `Germany`, `Mexico`, `Turkey`, `France`) + `Other` | `OneHotEncoder` |
| `Mental_Health_Score` *(Target)* | Continuous (`float64`) | `3.6` – `9.4` | Target variable (`y`) |

---

## 🔍 Key Engineering & Modeling Decisions

1. **Preserving Valid Rows on Cleaning:** Rather than dropping records with the impossible `-0.4` value in `Physical_Activity_Hours`, `.clip(lower=0)` caps the entry at `0.0` while keeping the student's remaining valid features intact.
2. **Preventing High-Cardinality Explosion:** Raw `Country` contains `111` distinct values. Grouping into the top 10 most frequent categories plus `"Other"` (`grouped_countries`) retains geographic signal while avoiding 100+ sparse one-hot columns (mirrored at inference time in `main.py`).
3. **Zero Data Leakage:** `train_test_split(..., test_size=0.30, random_state=42)` is applied **before** fitting any scaler or encoder.
4. **Single-Artifact Deployment:** Wrapping `ColumnTransformer` and the estimator inside one `scikit-learn` `Pipeline` (`Mental_Health_Model.pkl`) lets FastAPI call `.predict()` directly on raw JSON inputs without duplicating feature transformations.

---

## 📈 Model Benchmarks

Evaluated on the held-out 30% test split:

| Model | Train R² | Test R² | Test MAE | Test MSE | Status |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Linear Regression** *(Baseline)* | `0.7237` | `0.7398` | `0.5362` | `0.4570` | ✅ Completed |
| **Random Forest Regressor** | `0.9813` | `0.8779` | `0.3468` | — | ✅ Completed |

*(Also tuned with 5-fold `RandomizedSearchCV` across `n_estimators`, `max_depth`, `min_samples_split`, and `min_samples_leaf`.)*

---

## ⚡ API Reference

**Production Base URL:** `https://mansik-santulan-score-kdyw.onrender.com`

### `GET /`
Basic health/welcome check.

### `POST /predict`
Validates the 12 student inputs via `StudentData` (`Pydantic`) and returns the predicted score.

**Example Request:**
```json
{
  "Age": 21,
  "Gender": "Male",
  "Country": "India",
  "Academic_Level": "Undergraduate",
  "Most_Used_Platform": "Instagram",
  "Purpose_Of_Use": "Entertainment",
  "Avg_Daily_Usage_Hours": 4.5,
  "Daily_Unlocks": 120,
  "Study_Hours": 3.5,
  "Physical_Activity_Hours": 1.5,
  "Sleep_Hours_Per_Night": 7.0,
  "Stress_Level": "Medium"
}
```

**Example Response:**
```json
{
  "predicted_mental_health_socre": 6.72
}
```

---

## 📁 Repository Structure

```text
Mansik-Santulan-Score/
├── ML_Project.ipynb                                   # EDA, cleaning, ColumnTransformer pipeline & model training
├── Student Social Media And Mental Health Impact.csv  # Dataset (5,000 student records, 13 columns)
├── Mental_Health_Model.pkl                            # Serialized scikit-learn preprocessing + regressor pipeline
├── main.py                                            # FastAPI backend with Pydantic validation & /predict endpoint
├── requirements.txt                                   # Pinned Python dependencies for deployment
├── index.html                                         # MindScope web UI markup
├── style.css                                          # MindScope styling & light/dark themes
├── script.js                                          # Form validation, API integration & personalized action plan
├── ML Project.html                                    # Interactive 5-phase ML → API → Web build blueprint
└── README.md                                          # Project documentation
```

---

## 🚀 Run Locally

### 1. Clone the Repository
```bash
git clone https://github.com/DhruvPanchal0312/Mansik-Santulan-Score.git
cd Mansik-Santulan-Score
```

### 2. Install Dependencies
```bash
pip install -r requirements.txt
```

### 3. Start the FastAPI Backend
```bash
uvicorn main:app --reload
```
The API will be available at `http://127.0.0.1:8000` (interactive Swagger docs at `http://127.0.0.1:8000/docs`).

### 4. Launch the Frontend
- Open [`index.html`](index.html) in a browser (update `API_BASE` in [`script.js`](script.js) to `'http://127.0.0.1:8000'` if testing against your local FastAPI server).

---

## 👤 Author

**Dhruv Panchal**
- Live App: [MindScope on Render](https://mansik-santulan-score-1-149h.onrender.com)
- GitHub: [@DhruvPanchal0312](https://github.com/DhruvPanchal0312)
- Repository: [Mansik-Santulan-Score](https://github.com/DhruvPanchal0312/Mansik-Santulan-Score)
