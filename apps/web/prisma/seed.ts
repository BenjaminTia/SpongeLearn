// Seed data for SpongeLearn local testing
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const LOCAL_USER_ID = "local-user-001";

async function main() {
  console.log("🌱 Seeding local database...");

  // Create local user
  const user = await prisma.user.upsert({
    where: { id: LOCAL_USER_ID },
    update: {},
    create: {
      id: LOCAL_USER_ID,
      email: "local@spongelearn.local",
      name: "Local User",
      settings: {
        stylePreference: "comprehensive",
        difficultyPreference: "standard",
        analogyPreference: "more",
        examplePreference: "more_examples",
        studyGoal: "deep_understanding",
        darkMode: "system",
      },
    },
  });

  console.log(`  Local user ready: ${user.id}`);

  // Create a sample document with pre-generated content
  const document = await prisma.document.create({
    data: {
      userId: LOCAL_USER_ID,
      title: "Introduction to Machine Learning",
      sourceType: "pdf",
      fileKey: "/uploads/sample-ml-intro.pdf",
      fileName: "sample-ml-intro.pdf",
      fileSize: 1024000,
      pageCount: 45,
      status: "ready",
      progress: 100,
    },
  });

  console.log(`  Sample document: ${document.title} (${document.id})`);

  // Create outline nodes
  const chapters = [
    { title: "What is Machine Learning?", nodeType: "chapter", orderIndex: 0 },
    { title: "Supervised Learning", nodeType: "chapter", orderIndex: 1 },
    { title: "Unsupervised Learning", nodeType: "chapter", orderIndex: 2 },
    { title: "Neural Networks Basics", nodeType: "chapter", orderIndex: 3 },
  ];

  const outlineNodes = [];
  for (const ch of chapters) {
    const node = await prisma.outlineNode.create({
      data: {
        documentId: document.id,
        title: ch.title,
        nodeType: ch.nodeType,
        orderIndex: ch.orderIndex,
        sourceRef: `Chapter ${ch.orderIndex + 1}`,
      },
    });
    outlineNodes.push(node);
  }

  // Create concepts
  const conceptData = [
    { title: "What is Machine Learning?", description: "Core definition and intuition behind ML", difficulty: "beginner", orderIndex: 0 },
    { title: "Types of Machine Learning", description: "Supervised, unsupervised, and reinforcement learning", difficulty: "beginner", orderIndex: 1 },
    { title: "Training vs Inference", description: "Understanding the two phases of ML models", difficulty: "beginner", orderIndex: 2 },
    { title: "Linear Regression", description: "The simplest supervised learning algorithm", difficulty: "standard", orderIndex: 3 },
    { title: "Gradient Descent", description: "Optimization algorithm for training models", difficulty: "standard", orderIndex: 4 },
    { title: "Overfitting and Underfitting", description: "The bias-variance tradeoff explained", difficulty: "standard", orderIndex: 5 },
    { title: "K-Means Clustering", description: "Unsupervised learning for grouping data", difficulty: "standard", orderIndex: 6 },
    { title: "Perceptrons", description: "The building block of neural networks", difficulty: "standard", orderIndex: 7 },
    { title: "Activation Functions", description: "ReLU, Sigmoid, Tanh, and why they matter", difficulty: "advanced", orderIndex: 8 },
    { title: "Backpropagation", description: "How neural networks actually learn", difficulty: "advanced", orderIndex: 9 },
  ];

  const concepts = [];
  for (let i = 0; i < conceptData.length; i++) {
    const concept = await prisma.concept.create({
      data: {
        documentId: document.id,
        outlineNodeId: outlineNodes[Math.min(Math.floor(i / 3), outlineNodes.length - 1)].id,
        title: conceptData[i].title,
        description: conceptData[i].description,
        difficulty: conceptData[i].difficulty,
        orderIndex: conceptData[i].orderIndex,
        sourceRefs: [{ chapter: `Chapter ${Math.floor(i / 3) + 1}`, section: `Section ${(i % 3) + 1}` }],
      },
    });
    concepts.push(concept);
  }

  // Create prerequisite edges
  await prisma.conceptEdge.createMany({
    data: [
      { prerequisiteId: concepts[0].id, dependentId: concepts[1].id, whyNeeded: "Must understand what ML is before learning types" },
      { prerequisiteId: concepts[0].id, dependentId: concepts[3].id, whyNeeded: "Core ML concept before linear regression" },
      { prerequisiteId: concepts[3].id, dependentId: concepts[4].id, whyNeeded: "Need regression before gradient descent" },
      { prerequisiteId: concepts[4].id, dependentId: concepts[9].id, whyNeeded: "Gradient descent is fundamental to backpropagation" },
      { prerequisiteId: concepts[7].id, dependentId: concepts[8].id, whyNeeded: "Perceptron before activation functions" },
      { prerequisiteId: concepts[8].id, dependentId: concepts[9].id, whyNeeded: "Activation functions before backpropagation" },
    ],
  });

  // Create note pages for each concept
  for (const concept of concepts) {
    const notePage = await prisma.notePage.create({
      data: {
        documentId: document.id,
        conceptId: concept.id,
        title: concept.title,
        difficulty: concept.difficulty,
        orderIndex: concept.orderIndex,
        content: {
          conceptId: concept.id,
          title: concept.title,
          difficulty: concept.difficulty,
          prerequisites: [],
          cornell: {
            cues: [
              `Define: ${concept.title}`,
              "What should I be able to explain?",
              "Why does this matter?",
              "What is the core intuition?",
            ],
            notes: [
              {
                heading: "Plain-Language Explanation",
                content: `${concept.title} is a fundamental concept in machine learning. Think of it as teaching a computer to recognize patterns from examples, rather than programming explicit rules. Just like a child learns to identify cats by seeing many examples of cats, not by memorizing a definition.`,
              },
              {
                heading: "Why This Matters",
                content: `Understanding ${concept.title} is essential because it forms the foundation for more advanced ML techniques. Without this concept, you cannot build effective models or understand why some approaches work better than others.`,
              },
              {
                heading: "Core Definition",
                content: `${concept.title}: ${concept.description}. This concept connects theory to practice by providing a framework for solving real-world prediction and classification problems.`,
              },
            ],
            summary: `${concept.title} provides the essential building block for understanding how machines can learn from data. Master this concept to unlock deeper ML understanding.`,
          },
          feynman: {
            simpleExplanation: `Imagine you want to teach a friend how to recognize dogs. Instead of writing a 100-page rulebook about ears, tails, and fur, you just show them 1000 pictures. ${concept.title} is exactly that — teaching computers by showing examples.`,
            teachBackPrompt: `Try to explain ${concept.title} to someone who has never heard of machine learning. Use an analogy from everyday life.`,
            gapsToWatch: ["Confusing correlation with causation", "Assuming the model understands concepts the way humans do"],
          },
          analogies: [
            {
              analogy: "Learning to cook by following recipes vs understanding cooking principles",
              mapping: "Following recipes is like memorizing the training data; understanding principles is like a well-generalized model.",
              limitation: "ML models don't truly 'understand' principles — they learn statistical patterns.",
            },
          ],
          examples: [
            { level: "simple", example: "Predicting house prices based on square footage — a classic linear regression example." },
            { level: "intermediate", example: "Classifying emails as spam or not spam using a model trained on thousands of labeled emails." },
          ],
          misconceptions: [
            "ML models are not 'intelligent' — they are pattern matchers trained on data.",
            "A model that performs well on training data might fail on new data if it has overfit.",
          ],
          recallQuestions: [
            `Explain ${concept.title} in your own words without using technical jargon.`,
            "Why is it important to test a model on data it has never seen before?",
          ],
          quizQuestions: [
            {
              question: `What is the primary goal of ${concept.title}?`,
              type: "mcq",
              options: ["A) To memorize training data", "B) To learn patterns that generalize to new data", "C) To replace human decision-making", "D) To process data as fast as possible"],
              answer: "B) To learn patterns that generalize to new data",
              explanation: "The core goal of ML is generalization — applying learned patterns to unseen data. Memorization leads to overfitting.",
            },
          ],
          practiceProblems: [
            {
              problem: "You train a model that gets 99% accuracy on training data but only 60% on new data. What's happening and how would you fix it?",
              hint: "Think about what the gap between training and test accuracy tells you.",
              solutionSteps: [
                "Identify the problem: large gap between training and test accuracy indicates overfitting.",
                "The model has memorized specific training examples rather than learning general patterns.",
                "Solutions: add regularization, use data augmentation, simplify the model, or collect more training data.",
              ],
              finalAnswer: "The model is overfitting. Use regularization, data augmentation, or a simpler model to improve generalization.",
            },
          ],
          sourceRefs: [{ chapter: `Chapter ${Math.floor(concept.orderIndex / 3) + 1}`, section: `Section ${(concept.orderIndex % 3) + 1}` }],
        },
        sourceRefs: [{ chapter: `Chapter ${Math.floor(concept.orderIndex / 3) + 1}`, section: `Section ${(concept.orderIndex % 3) + 1}` }],
      },
    });

    // Create flashcards
    await prisma.flashcard.createMany({
      data: [
        {
          documentId: document.id,
          notePageId: notePage.id,
          conceptId: concept.id,
          front: `What is ${concept.title}?`,
          back: concept.description || `A core machine learning concept.`,
          difficulty: concept.difficulty,
        },
        {
          documentId: document.id,
          notePageId: notePage.id,
          conceptId: concept.id,
          front: `Why does ${concept.title} matter in ML?`,
          back: `It provides the foundation for understanding how models make predictions and improve over time.`,
          difficulty: concept.difficulty,
        },
      ],
    });
  }

  // Create a quiz
  const quiz = await prisma.quiz.create({
    data: {
      documentId: document.id,
      title: "Machine Learning Fundamentals Quiz",
      description: "Test your understanding of core ML concepts.",
    },
  });

  await prisma.quizQuestion.createMany({
    data: [
      {
        quizId: quiz.id,
        question: "What is the key difference between supervised and unsupervised learning?",
        questionType: "mcq",
        options: ["A) Supervised uses GPUs", "B) Supervised uses labeled data, unsupervised uses unlabeled data", "C) Supervised is always more accurate", "D) There is no difference"],
        answer: "B) Supervised uses labeled data, unsupervised uses unlabeled data",
        explanation: "Supervised learning requires input-output pairs (labeled data) to learn, while unsupervised learning finds patterns without explicit labels.",
        orderIndex: 0,
      },
      {
        quizId: quiz.id,
        question: "What is gradient descent used for?",
        questionType: "mcq",
        options: ["A) To classify images", "B) To optimize model parameters by minimizing the loss function", "C) To generate new data", "D) To visualize data"],
        answer: "B) To optimize model parameters by minimizing the loss function",
        explanation: "Gradient descent iteratively adjusts model parameters to reduce prediction error.",
        orderIndex: 1,
      },
      {
        quizId: quiz.id,
        question: "What is the purpose of an activation function in a neural network?",
        questionType: "mcq",
        options: ["A) To make the network faster", "B) To introduce non-linearity", "C) To reduce parameters", "D) To normalize input"],
        answer: "B) To introduce non-linearity",
        explanation: "Without activation functions, neural networks would just be linear transformations. Non-linearity allows them to approximate any function.",
        orderIndex: 2,
      },
    ],
  });

  console.log(`  Created ${concepts.length} concepts, note pages, flashcards + 1 quiz`);
  console.log(`\n  Document ID: ${document.id}`);
  console.log(`  Open http://localhost:3000/library to start studying\n`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
