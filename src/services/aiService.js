import OpenAI from 'openai'
import Anthropic from '@anthropic-ai/sdk'
import { GoogleGenerativeAI } from '@google/generative-ai'

const createPrompt = (dataTypes, count, includeEdgeCases = false, region = 'us', validationRules = {}) => {
  const typeDescriptions = {
    names: 'full names (first and last)',
    emails: 'email addresses',
    addresses: 'complete physical addresses with street, city, state, and ZIP code',
    creditCards: 'test credit card numbers (clearly marked as test/fake)',
    phones: 'phone numbers with area codes',
    companies: 'company names'
  }

  const requestedTypes = dataTypes.map(type => typeDescriptions[type]).join(', ')

  // Region-specific instructions
  const regionMap = {
    us: 'United States',
    uk: 'United Kingdom',
    ca: 'Canada',
    au: 'Australia',
    de: 'Germany',
    fr: 'France',
    es: 'Spain',
    it: 'Italy',
    jp: 'Japan',
    in: 'India',
    br: 'Brazil',
    mx: 'Mexico',
    mixed: 'various countries (international mix)'
  }
  
  const regionInstruction = region !== 'us' 
    ? `\n- Generate data specific to ${regionMap[region] || 'the United States'}`
    : ''

  // Validation rules instructions
  let rulesInstructions = ''
  if (validationRules.emailDomain && validationRules.emailDomain.trim()) {
    rulesInstructions += `\n- All email addresses must use the domain: ${validationRules.emailDomain.trim()}`
  }
  if (validationRules.phoneFormat && validationRules.phoneFormat !== 'any') {
    const formatMap = {
      us: '(XXX) XXX-XXXX format',
      international: '+X XXX XXX XXXX international format',
      digits: 'digits only, no formatting'
    }
    rulesInstructions += `\n- Phone numbers must be in ${formatMap[validationRules.phoneFormat]}`
  }
  if (validationRules.addressType && validationRules.addressType !== 'any') {
    const typeMap = {
      residential: 'residential addresses only',
      business: 'business addresses only',
      pobox: 'mix including PO boxes'
    }
    rulesInstructions += `\n- Use ${typeMap[validationRules.addressType]}`
  }
  if (validationRules.nameLength && validationRules.nameLength !== 'any') {
    const lengthMap = {
      short: '5-15 characters',
      medium: '15-30 characters',
      long: '30+ characters'
    }
    rulesInstructions += `\n- Names should be ${lengthMap[validationRules.nameLength]}`
  }

  let edgeCaseInstructions = ''
  if (includeEdgeCases) {
    edgeCaseInstructions = `
- Include edge cases for testing: special characters (é, ñ, ü), unicode characters, emojis
- Add some entries with very long values (near maximum realistic length)
- Include some entries with minimal values (single character names where applicable)
- Add international variations (different countries, languages)
- Include special cases like hyphenated names, compound last names, apartment numbers in addresses`
  }

  return `Generate ${count} realistic test data entries containing: ${requestedTypes}.

Requirements:
- Return ONLY valid JSON format
- Use this exact structure: an array of objects, where each object has the requested fields
- Field names should be: ${dataTypes.join(', ')}
- Make the data realistic but clearly fictional
- For credit cards, use test numbers (like 4111111111111111) and mark them as "TEST"
- Ensure diversity in the generated data${regionInstruction}${rulesInstructions}${edgeCaseInstructions}
- Do not include any explanatory text, only the JSON array

Example format:
[
  {
    ${dataTypes.map(type => `"${type}": "sample ${type} value"`).join(',\n    ')}
  }
]`
}

export async function generateTestData({ provider, model, apiKey, dataTypes, count, includeEdgeCases = false, region = 'us', validationRules = {} }) {
  try {
    let response

    if (provider === 'openai') {
      const openai = new OpenAI({
        apiKey: apiKey,
        dangerouslyAllowBrowser: true
      })

      const completion = await openai.chat.completions.create({
        model: model,
        messages: [
          {
            role: 'system',
            content: 'You are a test data generator. Generate realistic but fictional test data in valid JSON format. Always respond with only the JSON array, no additional text.'
          },
          {
            role: 'user',
            content: createPrompt(dataTypes, count, includeEdgeCases, region, validationRules)
          }
        ],
        temperature: 0.8,
        response_format: { type: 'json_object' }
      })

      response = completion.choices[0].message.content
      
      // If the response is wrapped in an object, extract the array
      try {
        const parsed = JSON.parse(response)
        if (parsed.data || parsed.results || parsed.items) {
          response = JSON.stringify(parsed.data || parsed.results || parsed.items, null, 2)
        } else if (Array.isArray(Object.values(parsed)[0])) {
          response = JSON.stringify(Object.values(parsed)[0], null, 2)
        } else {
          response = JSON.stringify(parsed, null, 2)
        }
      } catch (e) {
        // If parsing fails, use the response as is
      }

    } else if (provider === 'anthropic') {
      const anthropic = new Anthropic({
        apiKey: apiKey,
        dangerouslyAllowBrowser: true
      })

      const message = await anthropic.messages.create({
        model: model,
        max_tokens: 4096,
        messages: [
          {
            role: 'user',
            content: createPrompt(dataTypes, count, includeEdgeCases, region, validationRules)
          }
        ],
        temperature: 0.8
      })

      response = message.content[0].text
      
      // Extract JSON from the response
      const jsonMatch = response.match(/\[[\s\S]*\]/)
      if (jsonMatch) {
        response = JSON.stringify(JSON.parse(jsonMatch[0]), null, 2)
      }

    } else if (provider === 'google') {
      const genAI = new GoogleGenerativeAI(apiKey)
      const geminiModel = genAI.getGenerativeModel({ model: model })

      const result = await geminiModel.generateContent(createPrompt(dataTypes, count, includeEdgeCases, region, validationRules))
      const text = result.response.text()
      
      // Extract JSON from the response
      const jsonMatch = text.match(/\[[\s\S]*\]/)
      if (jsonMatch) {
        response = JSON.stringify(JSON.parse(jsonMatch[0]), null, 2)
      } else {
        response = text
      }
    }

    return response

  } catch (error) {
    console.error('Error generating test data:', error)
    
    if (error.status === 401 || error.message?.includes('API key')) {
      throw new Error('Invalid API key. Please check your API key and try again.')
    } else if (error.message?.includes('quota') || error.message?.includes('rate limit')) {
      throw new Error('API quota exceeded or rate limit reached. Please try again later.')
    } else if (error.message?.includes('model')) {
      throw new Error('Selected model is not available. Please try a different model.')
    }
    
    throw new Error(error.message || 'Failed to generate test data. Please try again.')
  }
}
