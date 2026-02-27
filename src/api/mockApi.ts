export type MockApiResponse = {
  status: number;
  message: string;
};

export const submitForm = async (email: string, amount: number): Promise<MockApiResponse> => {
  // Randomly select response:
  // 1: success (200)
  // 2: temporary failure (503)
  // 3: delayed success (responds after 5-10 seconds)

  const rand = Math.random();
  console.log(`[Mock API] Received request for ${email} - $${amount}`);

  if (rand < 0.33) {
    // 200 Success
    console.log('[Mock API] Random outcome: Immediate Success');
    return new Promise((resolve) => setTimeout(() => resolve({ status: 200, message: 'Success' }), 300));
  } else if (rand < 0.66) {
    // 503 Temporary failure
    console.log('[Mock API] Random outcome: Temporary Failure (503)');
    return new Promise((_, reject) => setTimeout(() => reject({ status: 503, message: 'Temporary Failure' }), 300));
  } else {
    // Delayed success
    const delay = Math.floor(Math.random() * 5000) + 5000; // 5000ms to 10000ms
    console.log(`[Mock API] Random outcome: Delayed Success (${delay}ms)`);
    return new Promise((resolve) => setTimeout(() => resolve({ status: 200, message: 'Delayed Success' }), delay));
  }
};
