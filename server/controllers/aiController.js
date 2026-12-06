

import { model } from "../utils/huggingfaceModel.js";
import { clerkClient } from "@clerk/express";
import sql from "../configs/db.js"
import {v2 as cloudinary} from "cloudinary"
import fs from 'fs'
import axios from 'axios'
import FormData from 'form-data'
import { createRequire } from "module";
import sharp from "sharp";

const require = createRequire(import.meta.url);
const pdf = require("pdf-parse");


export const generateArticle = async (req, res) => {
  try {
    const userId = req.userId;
    const { prompt, length } = req.body;

    const plan = req.plan;
    const free_usage = req.free_usage??0;
    

    if (plan !== "premium" && free_usage >= 10) {
      return res.json({
        success: false,
        message: "Limit reached. Upgrade to continue.",
      });
    }

    const response = await model.generateContent(
      prompt,
      {max_tokens: length}
    );

    const content = await response.response.text();

    
    await sql`
      INSERT INTO creations (user_id, prompt, content, type)
      VALUES (${userId}, ${prompt}, ${content}, 'article')
    `;

    if (plan !== "premium") {
      await clerkClient.users.updateUserMetadata(userId, {
        privateMetadata: {
          free_usage: free_usage + 1,
        },
      });
    }
 
    return res.json({
      success: true,
      content,
    });

  } catch (error) {
    console.error("generate Article Error",error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};




export const generateBolgTitle = async (req, res) => {
  try {
    const userId = req.userId;
    const { prompt } = req.body;

    const plan = req.plan;
    const free_usage = req.free_usage;

    if (plan !== "premium" && free_usage >= 10) {
      return res.json({
        success: false,
        message: "Limit reached. Upgrade to continue.",
      });
    }

    const response = await model.generateContent(
      `Generate 5 blog titles for the topic: ${prompt}`,
      {
        max_tokens: 100,
        temperature: 0.7,
      }
    );

    const content = await response.response.text();

 
    await sql`
      INSERT INTO creations (user_id, prompt, content, type)
      VALUES (${userId}, ${prompt}, ${content}, 'Blog Titles')
    `;

    if (plan !== "premium") {
      await clerkClient.users.updateUserMetadata(userId, {
        privateMetadata: {
          free_usage: free_usage + 1,
        },
      });
    }
 
    return res.json({
      success: true,
      content,
    });

  } catch (error) {
    console.error(error);
    return res.json({
      success: false,
      message: "Something went wrong",
    });
  }
};


export const generateImage = async (req, res) => {
  try {
    const userId = req.userId;
    const { prompt ,publish } = req.body;

    const plan = req.plan;
    

    if (plan !== "premium") {
      return res.json({
        success: false,
        message: "This feature is only available for premium subsciptions.",
      });
    }

    const form = new FormData()
    form.append('prompt', prompt) 

    const {data}= await axios.post("https://clipdrop-api.co/text-to-image/v1",form,{
      headers:{'x-api-key': process.env.CLIPDROP_API_KEY},
      responseType:"arraybuffer",
    })

    const base64Image = `data:image/png;base64,${Buffer.from(data,'binary').toString('base64')}`;

    const {secure_url} = await cloudinary.uploader.upload(base64Image)

 
    await sql`
      INSERT INTO creations (user_id, prompt, content, type, publish)
      VALUES (${userId}, ${prompt}, ${secure_url}, 'image',${publish ?? false})
    `;
 
    return res.json({
      success: true,
      content: secure_url,
    });

  } catch (error) {
    console.error(error);
    return res.json({
      success: false,
      message: "Something went wrong",
    });
  }
};




export const removeImageBackground = async (req, res) => {
  try {
    const userId = req.userId;
    const image = req.file;

    const plan = req.plan;
    

    if (plan !== "premium") {
      return res.json({
        success: false,
        message: "This feature is only available for premium subsciptions.",
      });
    }

    const {secure_url} = await cloudinary.uploader.upload(image.path,{
      background_removal: 'cloudinary_ai'
    })

    
 
    await sql`
      INSERT INTO creations (user_id, prompt, content, type)
      VALUES (${userId}, 'Remove background from the image', ${secure_url}, 'image')`;
 
    return res.json({
      success: true,
      content: secure_url,
    });

  } catch (error) {
    console.error(error);
    return res.json({
      success: false,
      message: "Something went wrong",
    });
  }
};


export const removeImageObject = async (req, res) => {
  try {
    const userId = req.userId;
    const {object} = req.body
    const image = req.file;

    const plan = req.plan;
    

    if (plan !== "premium") {
      return res.json({
        success: false,
        message: "This feature is only available for premium subsciptions.",
      });
    }

    const {public_id} = await cloudinary.uploader.upload(image.path)

    const imageUrl = cloudinary.url(public_id,{
      transformation: [{effect:`gen_remove:prompt_${object}`}],
      resource_type: 'image',
      sign_url: true,
      type: 'upload'
    })
 
    await sql`
      INSERT INTO creations (user_id, prompt, content, type)
      VALUES (${userId}, ${`Removed ${object} from image`}, ${imageUrl}, 'image')`;
 
    return res.json({
      success: true,
      content: imageUrl,
    });

  } catch (error) {
    console.error(error);
    return res.json({
      success: false,
      message: "Something went wrong",
    });
  }
};


export const imageCompressor = async (req, res) => {
  try {
    const userId = req.userId;
    const plan = req.plan;
    const image = req.file;
    const compressionQuality = Number(req.body.quality) || 70;

    if (plan !== "premium") {
      return res.status(403).json({
        success: false,
        message: "This feature is only available for premium users",
      });
    }

    if (!image) {
      return res.status(400).json({       
        success: false,
        message: "No image uploaded",
      });
    }

    
    const originalSize = image.size;

    
    const compressedBuffer = await sharp(image.path)
      .jpeg({ quality: compressionQuality })
      .toBuffer();

    
    const compressedSize = compressedBuffer.length;

    
    const { secure_url } = await cloudinary.uploader.upload(
      `data:image/jpeg;base64,${compressedBuffer.toString("base64")}`,
      {
        folder: "ai-saas/compressed-images",
      }
    );

   
    await sql`
      INSERT INTO creations (user_id, prompt, content, type)
      VALUES (
        ${userId},
        ${`Compressed image (${compressionQuality}%)`},
        ${secure_url},
        'image'
      )
    `;

    
    fs.unlinkSync(image.path);

    
    return res.json({
      success: true,
      content: secure_url,
      originalSize,
      compressedSize,
    });

  } catch (error) {
    console.error("Image Compressor Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};



export const resumeReview = async (req, res) => {
  try {

    const userId = req.userId;
    const plan = req.plan;
    const resume = req.file; 

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    if (plan !== "premium") {
      return res.status(403).json({
        success: false,
        message: "This feature is available only for premium users",
      });
    }

    if (!resume) {
      return res.status(400).json({
        success: false,
        message: "Please upload a resume PDF",
      });
    }

    if (resume.size > 5 * 1024 * 1024) {
      return res.status(400).json({
        success: false,
        message: "File size must be under 5MB",
      });
    }

    const dataBuffer = resume.buffer;

    
    const pdfData = await pdf(dataBuffer);

    

    let resumeText = pdfData.text;

    if (!resumeText || resumeText.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: "No readable text found in the PDF",
      });
    }

    
    const MAX_TEXT_LENGTH = 12000;
    if (resumeText.length > MAX_TEXT_LENGTH) {
      resumeText = resumeText.slice(0, MAX_TEXT_LENGTH);
    }
    const prompt = `
    Please review the following resume and provide constructive feedback.

    Include:
    - Strengths
    - Weaknesses
    - Areas for improvement
    - Suggestions to improve clarity, impact, and professionalism

    Resume Content:
    ${resumeText}
    `;

    const result = await model.generateContent(prompt, {
      temperature: 0.6,
      max_tokens: 800,
    });

    const content = await result.response.text();

    await sql`
      INSERT INTO creations (user_id, prompt, content, type)
      VALUES (${userId}, 'Resume Review', ${content}, 'resume')
    `;

    return res.status(200).json({
      success: true,
      content,
    });

  } catch (error) {
    console.error("Resume Review Error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong while reviewing the resume",
    });
  }
};





