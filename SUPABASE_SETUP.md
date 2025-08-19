# Supabase Database Setup for Budget App

This document contains the SQL scripts needed to set up the database schema for the budget app with user authentication and data persistence.

## Prerequisites

1. Create a new Supabase project at https://supabase.com/dashboard
2. Copy your project URL and anon key to your `.env` file
3. Navigate to the SQL Editor in your Supabase dashboard
4. Run the following SQL scripts in order

## 1. Create User Profiles Table

```sql
-- Create user_profiles table
CREATE TABLE user_profiles (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
    full_name TEXT,
    avatar_url TEXT,
    phone TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    UNIQUE(user_id)
);

-- Create RLS policies for user_profiles
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON user_profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile" ON user_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON user_profiles FOR UPDATE USING (auth.uid() = user_id);

-- Create function to handle user profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.user_profiles (user_id, full_name)
    VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to automatically create profile on user signup
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
```

## 2. Create User Transactions Table

```sql
-- Create user_transactions table
CREATE TABLE user_transactions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
    company TEXT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    date DATE NOT NULL,
    category TEXT,
    description TEXT,
    plaid_transaction_id TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create indexes for better performance
CREATE INDEX idx_user_transactions_user_id ON user_transactions(user_id);
CREATE INDEX idx_user_transactions_date ON user_transactions(date);
CREATE INDEX idx_user_transactions_category ON user_transactions(category);
CREATE INDEX idx_user_transactions_plaid_id ON user_transactions(plaid_transaction_id);

-- Create RLS policies for user_transactions
ALTER TABLE user_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own transactions" ON user_transactions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own transactions" ON user_transactions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own transactions" ON user_transactions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own transactions" ON user_transactions FOR DELETE USING (auth.uid() = user_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to update updated_at on user_transactions
CREATE TRIGGER update_user_transactions_updated_at
    BEFORE UPDATE ON user_transactions
    FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
```

## 3. Create User Budgets Table

```sql
-- Create user_budgets table
CREATE TABLE user_budgets (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
    category TEXT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    spent DECIMAL(10,2) DEFAULT 0 NOT NULL,
    emoji TEXT NOT NULL,
    color TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    UNIQUE(user_id, category)
);

-- Create indexes for better performance
CREATE INDEX idx_user_budgets_user_id ON user_budgets(user_id);
CREATE INDEX idx_user_budgets_category ON user_budgets(category);

-- Create RLS policies for user_budgets
ALTER TABLE user_budgets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own budgets" ON user_budgets FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own budgets" ON user_budgets FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own budgets" ON user_budgets FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own budgets" ON user_budgets FOR DELETE USING (auth.uid() = user_id);

-- Create trigger to update updated_at on user_budgets
CREATE TRIGGER update_user_budgets_updated_at
    BEFORE UPDATE ON user_budgets
    FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
```

## 4. Create Function to Update Budget Spending

```sql
-- Create function to recalculate budget spending
CREATE OR REPLACE FUNCTION update_budget_spending(target_user_id UUID)
RETURNS void AS $$
BEGIN
    UPDATE user_budgets
    SET spent = (
        SELECT COALESCE(SUM(ABS(amount)), 0)
        FROM user_transactions
        WHERE user_transactions.user_id = target_user_id
        AND user_transactions.category = user_budgets.category
        AND user_transactions.amount < 0 -- Only count expenses (negative amounts)
    )
    WHERE user_budgets.user_id = target_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function that can be called via RPC
CREATE OR REPLACE FUNCTION recalculate_user_budget_spending()
RETURNS void AS $$
BEGIN
    PERFORM update_budget_spending(auth.uid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

## 5. Optional: Create Triggers for Automatic Budget Updates

```sql
-- Create function to update budget spending when transactions change
CREATE OR REPLACE FUNCTION update_affected_budgets()
RETURNS TRIGGER AS $$
BEGIN
    -- Handle INSERT and UPDATE
    IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
        PERFORM update_budget_spending(NEW.user_id);
        RETURN NEW;
    END IF;

    -- Handle DELETE
    IF TG_OP = 'DELETE' THEN
        PERFORM update_budget_spending(OLD.user_id);
        RETURN OLD;
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create triggers to automatically update budget spending
CREATE TRIGGER trigger_update_budgets_on_transaction_change
    AFTER INSERT OR UPDATE OR DELETE ON user_transactions
    FOR EACH ROW EXECUTE PROCEDURE update_affected_budgets();
```

## 6. Enable Realtime (Optional)

If you want real-time updates when data changes:

```sql
-- Enable realtime for tables
ALTER PUBLICATION supabase_realtime ADD TABLE user_transactions;
ALTER PUBLICATION supabase_realtime ADD TABLE user_budgets;
ALTER PUBLICATION supabase_realtime ADD TABLE user_profiles;
```

## Setup Instructions

1. **Create Supabase Project**

   - Go to https://supabase.com/dashboard
   - Click "New Project"
   - Choose your organization and enter project details
   - Wait for the project to be created

2. **Get Your Credentials**

   - Go to Settings > API
   - Copy the "Project URL" and "anon public" key
   - Add these to your `.env` file:
     ```
     EXPO_PUBLIC_SUPABASE_URL=your_project_url_here
     EXPO_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
     ```

3. **Run the SQL Scripts**

   - Go to the SQL Editor in your Supabase dashboard
   - Copy and paste each SQL block above in order
   - Run each script by clicking "Run"

4. **Test Authentication**
   - Your app should now be able to sign up/sign in users
   - User profiles will be automatically created
   - Transactions and budgets will be stored per user

## Security Notes

- Row Level Security (RLS) is enabled on all tables
- Users can only access their own data
- All foreign keys reference the authenticated user
- Triggers automatically maintain data consistency

## Next Steps

After setting up the database:

1. Update your `.env` file with the Supabase credentials
2. Test the authentication flow in your app
3. Test adding transactions and budgets
4. Verify data persistence across app restarts
