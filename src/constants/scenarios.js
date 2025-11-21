export const TEST_SCENARIOS = [
  {
    id: 'custom',
    name: 'Custom Selection',
    description: 'Choose your own data types',
    dataTypes: [],
    isCustom: true
  },
  {
    id: 'ecommerce-users',
    name: 'E-commerce Users',
    description: 'Complete user profiles for online shopping',
    dataTypes: ['names', 'emails', 'addresses', 'phones', 'creditCards']
  },
  {
    id: 'simple-users',
    name: 'Simple User Profiles',
    description: 'Basic user information',
    dataTypes: ['names', 'emails', 'phones']
  },
  {
    id: 'contact-list',
    name: 'Contact List',
    description: 'Contact information with addresses',
    dataTypes: ['names', 'emails', 'phones', 'addresses']
  },
  {
    id: 'business-directory',
    name: 'Business Directory',
    description: 'Company information',
    dataTypes: ['companies', 'emails', 'phones', 'addresses']
  },
  {
    id: 'payment-testing',
    name: 'Payment Testing',
    description: 'User data with payment methods',
    dataTypes: ['names', 'emails', 'creditCards', 'addresses']
  },
  {
    id: 'mailing-list',
    name: 'Mailing List',
    description: 'Email marketing data',
    dataTypes: ['names', 'emails', 'companies']
  }
]

export const EXPORT_FORMATS = [
  {
    id: 'json',
    name: 'JSON',
    extension: 'json',
    contentType: 'application/json',
    description: 'Standard JSON format'
  },
  {
    id: 'csv',
    name: 'CSV',
    extension: 'csv',
    contentType: 'text/csv',
    description: 'Comma-separated values'
  },
  {
    id: 'sql',
    name: 'SQL',
    extension: 'sql',
    contentType: 'text/plain',
    description: 'SQL INSERT statements'
  }
]
