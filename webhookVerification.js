const VERIFY_TOKEN = "     ";

function webhookVerificationHandler(req, res) {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  
  console.log(`🔍 Webhook Verification Attempt:`);
  console.log(`   Mode: ${mode}`);
  console.log(`   Token: ${token}`);
  console.log(`   Challenge: ${challenge}`);
  console.log(`   Expected Token: ${VERIFY_TOKEN}`);
  
  if (mode === 'subscribe' && token === VERIFY_TOKEN) {
    console.log('✅ Webhook verification SUCCESS');
    res.status(200).send(challenge);
  } else {
    console.log('❌ Webhook verification FAILED');
    res.sendStatus(403);
  }
}

module.exports = webhookVerificationHandler;