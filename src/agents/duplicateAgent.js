// FinanceAI — DuplicateAgent
// Smart fingerprint-based dedup + fuzzy matching between SMS and statements

class DuplicateAgent {

    /**
     * Check for duplicates within a batch of new transactions
     * Returns { unique: [], duplicates: [], overlapPercent }
     */
    deduplicateNew(newTransactions, existingFingerprints = new Set()) {
        const unique = [];
        const duplicates = [];
        const seenInBatch = new Set();

        for (const tx of newTransactions) {
            const fp = tx.fingerprint;

            if (!fp) {
                // No fingerprint, treat as unique
                unique.push(tx);
                continue;
            }

            if (existingFingerprints.has(fp) || seenInBatch.has(fp)) {
                duplicates.push(tx);
            } else {
                unique.push(tx);
                seenInBatch.add(fp);
            }
        }

        const overlapPercent = newTransactions.length > 0
            ? (duplicates.length / newTransactions.length) * 100
            : 0;

        return { unique, duplicates, overlapPercent };
    }

    /**
     * Fuzzy match SMS transactions against statement transactions.
     * Matches by: similar amount (±5%) AND date within ±2 days
     */
    fuzzyMatchSMSToStatements(smsTransactions, statementTransactions) {
        const matched = [];
        const unmatched = [];
        const usedStatementIds = new Set();

        for (const sms of smsTransactions) {
            let bestMatch = null;
            let bestScore = 0;

            for (const stmt of statementTransactions) {
                if (usedStatementIds.has(stmt.id || stmt.fingerprint)) continue;

                const score = this._fuzzyScore(sms, stmt);
                if (score > bestScore && score >= 0.7) {
                    bestScore = score;
                    bestMatch = stmt;
                }
            }

            if (bestMatch) {
                matched.push({ sms, statement: bestMatch, score: bestScore });
                usedStatementIds.add(bestMatch.id || bestMatch.fingerprint);
            } else {
                unmatched.push(sms);
            }
        }

        return { matched, unmatched };
    }

    _fuzzyScore(txA, txB) {
        let score = 0;

        // Amount match (±5%)
        const amtA = Math.abs(txA.amount);
        const amtB = Math.abs(txB.amount);
        if (amtA === 0 || amtB === 0) return 0;

        const amtDiff = Math.abs(amtA - amtB) / Math.max(amtA, amtB);
        if (amtDiff <= 0.01) score += 0.5;       // Exact match
        else if (amtDiff <= 0.05) score += 0.35;  // Within 5%
        else return 0;                             // Too different

        // Date match (±2 days)
        const dateA = new Date(txA.date);
        const dateB = new Date(txB.date);
        const dayDiff = Math.abs(dateA - dateB) / (1000 * 60 * 60 * 24);

        if (dayDiff === 0) score += 0.3;
        else if (dayDiff <= 1) score += 0.2;
        else if (dayDiff <= 2) score += 0.1;
        else return 0;

        // Description similarity (bonus)
        const descA = (txA.description || '').toLowerCase();
        const descB = (txB.description || '').toLowerCase();
        if (descA && descB) {
            const commonWords = this._commonWords(descA, descB);
            score += Math.min(commonWords * 0.05, 0.2);
        }

        return score;
    }

    _commonWords(a, b) {
        const wordsA = new Set(a.split(/\s+/).filter(w => w.length > 2));
        const wordsB = new Set(b.split(/\s+/).filter(w => w.length > 2));
        let common = 0;
        wordsA.forEach(w => { if (wordsB.has(w)) common++; });
        return common;
    }

    /**
     * Get existing fingerprints from database
     */
    async getExistingFingerprints(storageAgent) {
        const transactions = await storageAgent.getTransactions({ limit: 100000 });
        return new Set(transactions.map(t => t.fingerprint).filter(Boolean));
    }
}

export default new DuplicateAgent();
