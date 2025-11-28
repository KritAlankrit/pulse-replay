# Pulse Replay — MVP
Full-Stack Engineer Intern Task (Use Case & Feature Innovation)

Pulse Replay is a lightweight prototype of a proactive follow-up assistant that detects implicit commitments inside emails/notes and helps users close open loops with smart reminders and auto-drafted follow-ups.

This project demonstrates:
• Product thinking  
• Full-stack execution (Next.js + TypeScript)  
• LLM integration with graceful fallback  
• UI/UX workflow design  
• Local persistence via browser storage  
• Fast, iterative feature prototyping

------------------------------------------------------------
WHAT PULSE REPLAY DOES
------------------------------------------------------------

1) Detects implicit commitments  
Paste any email or meeting text — Pulse Replay extracts:
• Whether a follow-up is implied  
• Action / task  
• Deadline  
• Assignee  
• Automatically generated follow-up draft  

Works with:  
• LLM-powered analysis (OpenAI ChatCompletions)  
• Heuristic fallback (when API key missing or quota exceeded)

2) Saves follow-ups with context  
A “Follow-up Board” stores:
• Text snippet  
• Action  
• Due date  
• Draft  
• Status (open/resolved)  

This prototype uses localStorage for persistence — ideal for fast experimentation.

3) Helps close loops quickly  
Each follow-up supports:
• Open Draft (via mailto)  
• One-click Send  
• Snooze (1d / 3d / 7d)  
• Mark Done  
• Delete  

Drafts open directly in the user's email client.

------------------------------------------------------------
TECH STACK
------------------------------------------------------------

• Next.js 14 (App Router)  
• TypeScript  
• React Client Components  
• LocalStorage persistence  
• Optional OpenAI LLM integration (`gpt-4o-mini`)  
• Inline CSS for simplicity  

No backend database or auth required for the prototype, but design aligns with:
• Neon/Postgres  
• Serverless API routes  
• Multi-agent orchestration workflows

------------------------------------------------------------
PROJECT STRUCTURE
------------------------------------------------------------

/src  
  /app  
    /api/analyze/route.ts   (LLM + heuristic analyzer)  
    /page.tsx               (Main UI + follow-up board)  
globals.css (optional)  
.env.local (ignored)  
README.md  

------------------------------------------------------------
INSTALLATION & SETUP
------------------------------------------------------------

1. Install dependencies:
   npm install

2. Create a .env.local file in project root:
   OPENAI_API_KEY=sk-REPLACE_ME    # optional  
   OPENAI_MODEL=gpt-4o-mini        # default  

If OPENAI_API_KEY is empty, the app automatically switches to heuristic mode.

3. Run development server:
   npm run dev

4. Open in browser:
   http://localhost:3000

------------------------------------------------------------
HOW TO USE (DEMO FLOW)
------------------------------------------------------------

1. Paste an email into the input area  
2. Click “Analyze”  
3. Review extracted insights + auto-drafted message  
4. Click “Save follow-up”  
5. See item appear in the Follow-Up Board  
6. Try:
   • Open  
   • Send (mailto)  
   • Snooze  
   • Mark done  
   • Delete  
7. Refresh — everything persists via localStorage.

------------------------------------------------------------
NOTES & TRADEOFFS
------------------------------------------------------------

• Natural language deadline parsing is intentionally simple  
• Persistence uses client storage for portability  
• Email sending uses `mailto:` protocol  
• UI uses plain inline styles for fast experimentation  
• LLM output is JSON-parsed with graceful fallback  

------------------------------------------------------------
PRODUCT REASONING (WHY THIS FEATURE)
------------------------------------------------------------

Pulse Replay is built around a key idea:  
Most user commitments are *implicit* — buried in email threads, meeting notes, or quick replies.  
Pulse should proactively surface these and help close the loop.

This prototype demonstrates:
• LLM analysis → structured commitments  
• Formation of memory objects  
• Follow-up lifecycle handling  
• Lightweight workflow automation  
• Extendable foundations for Pulse’s multi-agent system

If extended in production:
• Real email + calendar integration (OAuth)  
• Long-term memory graph (embeddings)  
• Smart scheduling into Pulse Tasks  
• Multi-agent follow-up workflows  

------------------------------------------------------------
STATUS
------------------------------------------------------------

MVP complete, stable, and demo-ready.  
Works with or without an LLM API key.

------------------------------------------------------------
AUTHOR
------------------------------------------------------------

Alankrit Sharma  
