<div align="center">

# 🧠 Mansik Santulan Score
### Student Social Media & Mental Health Score Predictor

![Status](https://img.shields.io/badge/Status-In%20Progress-amber?style=for-the-badge)
![Python](https://img.shields.io/badge/Python-3.x-3776AB?style=for-the-badge&logo=python&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-ML%20Pipeline-F7931E?style=for-the-badge&logo=scikitlearn&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Planned-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Render](https://img.shields.io/badge/Deploy-Render%20(Planned)-46E3B7?style=for-the-badge&logo=render&logoColor=black)

An end-to-end machine learning project that predicts a student's **Mental Health Score** (`3.6` – `9.4`) from daily social media habits, lifestyle factors, demographics, and stress levels — built with a reproducible `scikit-learn` pipeline and designed to ship as a **FastAPI + Pydantic + Web UI** application.

</div>

> [!NOTE]
> **Active Development:** This repository is currently a work in progress. **Part 1 (EDA, Data Cleaning, Feature Engineering, Preprocessing Pipeline & Baseline Modeling)** is implemented in `ML_Project.ipynb`. **Random Forest tuning, pipeline serialization, the FastAPI + Pydantic backend, frontend UI, and Render deployment** are actively in progress and tracked in the roadmap below.

---

## 📌 Problem Statement

Excessive social media usage, poor sleep, low physical activity, and high academic stress can significantly impact student well-being. Given 12 demographic, behavioral, and lifestyle features for a student, this **regression** project predicts their continuous `Mental_Health_Score` while ensuring every preprocessing step is encapsulated inside a single production-ready pipeline.

---

## 🗺️ System Architecture & Build Blueprint

The project follows a five-phase **ML → API → Web** architecture (also documented interactively in [`ML Project.html`](ML%20Project.html)):

```mermaid
flowchart LR
    A["📊 Raw Dataset<br/>(5,000 Students, 13 Cols)"] --> B["🧹 Cleaning & Engineering<br/>(Dedup, Clip, Country Top-10)"]
    B --> C["⚙️ ColumnTransformer<br/>(Log1p, Scale, Ordinal, OHE)"]
    C --> D["🤖 Regressor Pipeline<br/>(LinearReg / RandomForest)"]
    D -. "Next" .-> E["💾 Saved Pipeline<br/>(joblib .pkl)"]
    E -. "Planned" .-> F["⚡ FastAPI + Pydantic<br/>(/predict & /health)"]
    F -. "Planned" .-> G["🌐 HTML / CSS / JS UI<br/>(Hosted on Render)"]
```

---

## 🚧 Project Roadmap & Progress

### Phase 01 — Machine Learning Model Build *(In Progress)*
- [x] Load & inspect dataset (`5,000` rows × `13` columns, `0` missing values)
- [x] Exploratory Data Analysis (6 targeted plots + IQR outlier analysis)
- [x] Data cleaning (removed `2` duplicate rows → `4,998` rows; clipped negative `Physical_Activity_Hours` minimum `-0.4` to `0.0`)
- [x] Skewness check across numeric columns (`Study_Hours` skew `0.436` handled via `np.log1p`)
- [x] Feature engineering (`Country` reduced from `111` unique values to Top 10 + `"Other"`)
- [x] Leakage-free train/test split (`70/30`, `random_state=42`) performed prior to preprocessing
- [x] Unified `ColumnTransformer` + `Pipeline` architecture
- [x] Baseline `LinearRegression` pipeline trained & evaluated
- [ ] Train & tune `RandomForestRegressor` with `RandomizedSearchCV` *(pipeline initialized)*
- [ ] Compare models (R², MAE, RMSE), inspect feature importance, and export the full pipeline via `joblib.dump()`

### Phase 02 — FastAPI Service Layer *(Planned)*
- [ ] Load serialized `.pkl` pipeline once at application startup
- [ ] Expose `POST /predict` and `GET /health` endpoints
- [ ] Serve static frontend assets from the same FastAPI app (same-origin, zero CORS overhead)

### Phase 03 — Pydantic Validation *(Planned)*
- [ ] Define strict typed request & response schemas for all input features
- [ ] Enforce realistic field constraints so invalid payloads return automatic `422` errors

### Phase 04 — Frontend UI *(Planned)*
- [ ] Build clean HTML/CSS input form and wire `fetch()` requests to `/predict`
- [ ] Display predicted mental health score with loading and error states

### Phase 05 — Deployment *(Planned)*
- [ ] Add `requirements.txt` and configure Render Web Service with `$PORT`

---

## 📊 Dataset Overview

**Source file:** `Student Social Media And Mental Health Impact.csv`
- **Rows:** `5,000` raw (`4,998` after dropping 2 duplicates)
- **Features:** `12` input features + `1` continuous target (`Mental_Health_Score`)
- **Target range:** `3.6` to `9.4` (mean: `6.23`, std: `1.28`)

| Feature | Type | Values / Range | Preprocessing Strategy |
| :--- | :--- | :--- | :--- |
| `Age` | Numeric (`int64`) | `18` – `24` | `StandardScaler` |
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

## 🔍 Key EDA & Preprocessing Decisions

1. **Preserving Valid Rows on Cleaning:** Rather than dropping records with the impossible `-0.4` value in `Physical_Activity_Hours`, `.clip(lower=0)` caps the entry at `0.0` while keeping the student's remaining valid features intact.
2. **Preventing High-Cardinality Explosion:** Raw `Country` contains `111` distinct values. Grouping into the top 10 most frequent categories plus `"Other"` (`grouped_countries`) retains geographic signal while avoiding 100+ sparse one-hot columns.
3. **Zero Data Leakage:** `train_test_split(..., test_size=0.30, random_state=42)` is applied **before** fitting any scaler or encoder.
4. **Single-Artifact Deployment Design:** Wrapping `ColumnTransformer` and the estimator inside one `scikit-learn` `Pipeline` guarantees that future FastAPI inference can call `.predict()` directly on raw JSON inputs without duplicating feature transformations.

---

## 📈 Current Model Benchmarks

Evaluated on the held-out 30% test split:

| Model | Train R² | Test R² | Test MAE | Test MSE | Status |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Linear Regression** *(Baseline)* | `0.7237` | `0.7398` | `0.5362` | `0.4570` | ✅ Completed |
| **Random Forest Regressor** *(Tuned)* | — | — | — | — | 🔄 In Progress |

---

## 📁 Repository Structure

```text
Mansik-Santulan-Score/
├── ML_Project.ipynb                                   # Main EDA, preprocessing, pipeline & modeling notebook
├── Student Social Media And Mental Health Impact.csv  # Dataset (5,000 student records, 13 columns)
├── ML Project.html                                    # Interactive 5-phase ML → API → Web build blueprint
└── README.md                                          # Project documentation
```

---

## 🚀 Getting Started

### 1. Clone the Repository
```bash
git clone https://github.com/DhruvPanchal0312/Mansik-Santulan-Score.git
cd Mansik-Santulan-Score
```

### 2. Install Dependencies
```bash
pip install pandas numpy matplotlib seaborn scikit-learn jupyter
```

### 3. Run the Notebook or View the Blueprint
- **Notebook:** Open `ML_Project.ipynb` in Jupyter Notebook / VS Code / Google Colab and run cells sequentially.
- **Interactive Build Guide:** Open `ML Project.html` in any web browser to view the 5-sheet architecture checklist.

---

## 👤 Author

**Dhruv Panchal**
- GitHub: [@DhruvPanchal0312](https://github.com/DhruvPanchal0312)
- Repository: [Mansik-Santulan-Score](https://github.com/DhruvPanchal0312/Mansik-Santulan-Score)
