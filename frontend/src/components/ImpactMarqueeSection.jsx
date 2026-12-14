import React, { useMemo } from 'react';
import { TestimonialMarquee } from './ui/testimonial-marquee';
import './ImpactMarqueeSection.css';

const ROW_1_DEFAULT = [
  {
    quote: 'Ingested 100K+ Maharashtra Government Resolutions & tender PDFs into an automated Sentence-BERT document intelligence pipeline.',
    name: '100K+ Docs',
    role: 'GRGPT · Document Ingestion',
    badge: '100K',
    rating: 5,
    color: '#ffb38a'
  },
  {
    quote: '1,037,086 Sentence-BERT vector chunks indexed in a production Qdrant cluster with metadata retention and domain-restricted retrieval.',
    name: '1,037,086 Vectors',
    role: 'Qdrant Cluster · Vector Scale',
    badge: '1M+',
    rating: 5,
    color: '#9ad7ff'
  },
  {
    quote: 'Hybrid dense Sentence-BERT + sparse Rank-BM25 retrieval fused via Reciprocal Rank Fusion sustains 2–3s grounded context lookups.',
    name: '2–3s Recall',
    role: 'Hybrid Search · RRF Retrieval',
    badge: '<3s',
    rating: 5,
    color: '#c4b5fd'
  },
  {
    quote: 'Delivered sub-50ms p50 model inference latency in production via ONNX Runtime execution and high-throughput vLLM serving.',
    name: '<50ms p50 SLA',
    role: 'ONNX Runtime · vLLM Serving',
    badge: '50m',
    rating: 5,
    color: '#a7f3d0'
  },
  {
    quote: 'Dual LLM-as-Judge telemetry comparing Claude and GPT-4o outputs against strict Pydantic schemas achieved 94% inter-rater agreement.',
    name: '94% Agreement',
    role: 'LLM-Eval · Dual-Judge Suite',
    badge: '94%',
    rating: 5,
    color: '#fcd34d'
  },
  {
    quote: 'Automated INT8 post-training quantization reduced transformer inference latency by 1.8× without sacrificing classification accuracy.',
    name: '1.8× Speedup',
    role: 'DistilBERT · INT8 Quantized',
    badge: '1.8x',
    rating: 5,
    color: '#f9a8d4'
  },
  {
    quote: 'Achieved 92.4% DistilBERT classification accuracy (0.924 F1) validated under Locust load testing and Nginx 90/10 canary rollouts.',
    name: '92.4% Accuracy',
    role: 'Transformers · Canary MLOps',
    badge: 'F1',
    rating: 5,
    color: '#93c5fd'
  },
  {
    quote: 'Planner → Writer → Critic autonomous multi-agent execution reduced manual workflow authoring time by 75% with real-time SSE streams.',
    name: '75% Time Saved',
    role: 'Agent-525 · Agentic Loops',
    badge: '75%',
    rating: 5,
    color: '#fdba74'
  }
];

const ROW_2_DEFAULT = [
  {
    quote: 'Achieved 92.4% classification accuracy (0.924 F1) under Locust stress testing backed by MLflow experiment tracking and Nginx 90/10 canary splits.',
    name: '92.4% Accuracy',
    role: 'DistilBERT MLOps · Canary',
    badge: 'F1',
    rating: 5,
    color: '#93c5fd'
  },
  {
    quote: 'Continuous ingestion of 100K+ PDFs with deduplication, chunk provenance metadata, and async FastAPI vector upserts into Qdrant clusters.',
    name: '100K+ Docs',
    role: 'Document Intelligence · Async',
    badge: '100',
    rating: 5,
    color: '#fdba74'
  },
  {
    quote: 'Evidently AI monitors live embedding and label drift, automatically capturing high-loss production samples to trigger closed-loop LoRA tuning.',
    name: 'Drift Watch',
    role: 'Evidently AI · LoRA Trigger',
    badge: 'DW',
    rating: 5,
    color: '#a7f3d0'
  },
  {
    quote: 'Bilingual Marathi and English legal querying with domain-restricted citations ensures grounded responses backed directly by official source pages.',
    name: 'Zero Hallucination',
    role: 'GRGPT · Bilingual Retrieval',
    badge: 'ZH',
    rating: 5,
    color: '#c4b5fd'
  },
  {
    quote: 'Transfer-learned ResNet-18 vision pipeline reached 93.7% validation accuracy paired with Grad-CAM saliency maps and AWS S3 artifact registry.',
    name: '93.7% Vision Acc',
    role: 'ResNet-18 · Grad-CAM Saliency',
    badge: 'CV',
    rating: 5,
    color: '#ffb38a'
  },
  {
    quote: 'Multi-stage Docker & Compose containers plus GitHub Actions test workflows validate schema integrity and regression benchmarks on every commit.',
    name: 'CI/CD Gate',
    role: 'Docker · GitHub Actions',
    badge: 'CI',
    rating: 5,
    color: '#9ad7ff'
  }
];

const ROW_3_DEFAULT = [
  {
    quote: '8 documented production repositories spanning RAG architectures, quantization pipelines, and structured multi-agent systems on GitHub.',
    name: '8 Open Repos',
    role: 'github.com/shreecloudai',
    badge: 'GH',
    rating: 5,
    color: '#fcd34d'
  },
  {
    quote: '100+ downloads on published HuggingFace tokenizers, transformer adapters, and evaluation checkpoints curated for open ML reproducibility.',
    name: '100+ HF Pulls',
    role: 'huggingface.co/shreecloud',
    badge: 'HF',
    rating: 5,
    color: '#f9a8d4'
  },
  {
    quote: 'Feast online feature store backed by Redis keeps inference feature latency deterministic during traffic spikes.',
    name: '42ms Serving',
    role: 'Feast + Redis Feature Store',
    badge: '42',
    rating: 5,
    color: '#93c5fd'
  },
  {
    quote: 'Structured Pydantic validators reject malformed tool payloads at runtime before downstream execution or database writes occur.',
    name: 'Typed Contracts',
    role: 'Pydantic · FastAPI Runtime',
    badge: 'TY',
    rating: 5,
    color: '#fdba74'
  },
  {
    quote: 'DuckDB + MLflow telemetry queries inspect p50/p95/p99 request distributions, token throughput, and judge score histograms in milliseconds.',
    name: 'Full Telemetry',
    role: 'MLflow · DuckDB Analytics',
    badge: 'TL',
    rating: 5,
    color: '#a7f3d0'
  },
  {
    quote: '99.98% uptime verified across containerized API endpoints behind Nginx reverse-proxy health probes and automatic rollback policies.',
    name: '99.98% Uptime',
    role: 'Nginx Reverse Proxy · AWS',
    badge: 'UP',
    rating: 5,
    color: '#ffb38a'
  }
];

export default function ImpactMarqueeSection({
  sectionTag = 'Telemetry & Precision',
  heading = 'Impact & Telemetry',
  subheading = 'Measured in production, not notebooks.',
  description = 'Every system is engineered against strict latency budgets, verified retrieval accuracy, and reproducible containerized infrastructure.',
  metrics,
  pillars,
  onCtaClick
}) {
  const rows = useMemo(() => {
    const customRow =
      Array.isArray(metrics) && metrics.length >= 4
        ? metrics.map((m, idx) => {
            const fallback = ROW_1_DEFAULT[idx % ROW_1_DEFAULT.length];
            const isRichText = Boolean(m.quote || (m.label && m.label.length >= 65));
            return {
              quote: isRichText ? (m.quote || m.label) : fallback.quote,
              name: m.number || fallback.name,
              role: m.tag || fallback.role,
              badge: fallback.badge,
              rating: 5,
              color: fallback.color
            };
          })
        : ROW_1_DEFAULT;

    const pillarExtras =
      Array.isArray(pillars) && pillars.length > 0
        ? pillars.map((p, idx) => ({
            quote: p.desc,
            name: p.title,
            role: p.tag,
            badge: `0${idx + 1}`,
            rating: 5,
            color: ROW_2_DEFAULT[idx % ROW_2_DEFAULT.length].color
          }))
        : [];

    const row2 = pillarExtras.length ? [...pillarExtras, ...ROW_2_DEFAULT.slice(0, 4)] : ROW_2_DEFAULT;
    return [customRow, row2, ROW_3_DEFAULT];
  }, [metrics, pillars]);

  return (
    <div className="impmq-section-inner">
      <header className="impmq-header" data-section-reveal>
        <p className="impmq-eyebrow">{sectionTag}</p>
        <h2 className="impmq-title">{heading}</h2>
        <p className="impmq-desc">
          {subheading} {description}
        </p>
        <div className="impmq-summary-pill">
          <span className="impmq-summary-score">99.98%</span>
          <span>across 8 production SLA benchmarks</span>
        </div>
      </header>

      <div className="impmq-marquee-wrap">
        <TestimonialMarquee rows={rows} speed={34} showStars={false} />
      </div>

      <div className="impmq-cta-wrap" data-section-reveal>
        <button type="button" className="impmq-cta-btn" onClick={onCtaClick}>
          Start a conversation
        </button>
      </div>
    </div>
  );
}
