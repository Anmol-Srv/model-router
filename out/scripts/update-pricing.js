"use strict";
/**
 * Pricing Update Script
 *
 * Updates the pricing snapshots for various providers.
 *
 * Usage: npm run pricing:update
 *
 * Note: This script provides a template for updating pricing.
 * Pricing pages often require JavaScript rendering, so manual
 * updates may be needed.
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const path = __importStar(require("path"));
const PRICING_DIR = path.join(__dirname, '..', 'data', 'pricing');
const PRICING_SOURCES = {
    openai: 'https://openai.com/api/pricing',
    anthropic: 'https://anthropic.com/pricing',
    google: 'https://ai.google.dev/pricing'
};
/**
 * Display update instructions for a provider.
 */
function showUpdateInstructions(provider) {
    const sourceUrl = PRICING_SOURCES[provider] || 'Unknown';
    console.log(`\n📦 ${provider.toUpperCase()} Pricing`);
    console.log('-'.repeat(30));
    console.log(`Source: ${sourceUrl}`);
    console.log('');
    console.log('Update data/pricing/' + provider + '.json with:');
    console.log(JSON.stringify({
        lastUpdated: new Date().toISOString().split('T')[0],
        sourceUrl: sourceUrl,
        models: [
            {
                name: 'model-name',
                input_per_1m: 1.00,
                output_per_1m: 4.00,
                cached_input_per_1m: 0.25
            }
        ]
    }, null, 2));
}
/**
 * Main update function.
 */
async function updatePricing() {
    console.log('💰 Pricing Update Script');
    console.log('========================');
    console.log('');
    console.log('This script provides instructions for updating pricing data.');
    console.log('Pricing pages often use JavaScript rendering, so manual');
    console.log('updates are recommended.');
    for (const provider of Object.keys(PRICING_SOURCES)) {
        showUpdateInstructions(provider);
    }
    console.log('\n');
    console.log('After updating JSON files, verify with:');
    console.log('  cat data/pricing/*.json | jq .');
    console.log('');
}
// Run the update
updatePricing().catch(console.error);
//# sourceMappingURL=update-pricing.js.map